# Edge Cases and Failure Scenarios

This document details edge cases, failure modes, and unexpected scenarios the system may encounter, along with how the code handles each.

---

## 1. Concurrency Issues

### 1.1 Concurrent Transaction Updates

**Scenario**: User opens transaction in two browser tabs and saves different changes simultaneously.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:489-581`

**Behavior**:

- First request acquires pessimistic lock, updates successfully
- Second request waits for lock, then reads stale version
- `assertVersionCompatibility` at line 505 detects version mismatch
- Throws `ConflictException` with `TRANSACTION_VERSION_CONFLICT` code

**Current Handling**: ✅ Adequate - version-based optimistic locking implemented

---

### 1.2 Concurrent Transaction Deletes

**Scenario**: User sends delete request while another delete is in progress.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:583-615`

**Behavior**:

- First delete marks transaction as deleted, reverses balance
- Second delete finds `isDeleted: true`, throws NotFoundException

**Current Handling**: ⚠️ Missing pessimistic lock - could cause double balance reversal in race condition

---

### 1.3 Bulk Delete Race Condition

**Scenario**: User bulk deletes transactions while individual transactions are being modified.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:617-637`

**Behavior**: Sequential processing with try-catch per item - partial success possible

**Current Handling**: ⚠️ Non-atomic - some deletes may succeed, others fail silently in error array

---

### 1.4 Demo User Session Collision

**Scenario**: Two users get demo accounts with same timestamp+random suffix.

**Code Location**: `backend/src/modules/auth/auth.service.ts:272-274`

```typescript
const timestamp = Date.now();
const randomSuffix = Math.floor(Math.random() * 10000);
const demoEmail = `demo_${timestamp}_${randomSuffix}@fms.app`;
```

**Behavior**:

- `Math.random()` has ~10,000 possible values
- With high traffic, collision probability increases
- Database unique constraint on email would fail on collision

**Current Handling**: ⚠️ Inadequate - should use UUID or handle unique constraint failure with retry

---

## 2. Malformed Inputs

### 2.1 Invalid JWT Token

**Scenario**: User presents expired, malformed, or tampered JWT token.

**Code Location**: `backend/src/common/guards/jwt-auth.guard.ts:24-35`

**Behavior**:

- `handleRequest` catches auth errors
- Throws `UnauthorizedException('Invalid or expired token')`

**Current Handling**: ✅ Adequate

---

### 2.2 SQL Injection via Sort Parameter

**Scenario**: Attacker passes `sortBy=id; DROP TABLE users;--`

**Code Location**: `backend/src/modules/accounts/accounts.service.ts:96`

```typescript
const safeSort = this.SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
```

**Behavior**: Whitelist validation prevents injection

**Current Handling**: ✅ Good - whitelist approach

---

### 2.3 JSONB Query in Idempotency Check

**Scenario**: `idempotencyKey` passed but metadata column is NULL.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:105-115`

**Behavior**:

```typescript
where: {
  userId,
  metadata: { idempotencyKey: createDto.idempotencyKey } as any,
}
```

When metadata is NULL, this query may not match correctly.

**Current Handling**: ⚠️ Fragile - relies on JSONB containing the key

---

### 2.4 Invalid Date Formats in Import

**Scenario**: CSV contains dates like "NOT_A_DATE" or "2024-13-45"

**Code Location**: `backend/src/modules/import/import.service.ts:537-573`

**Behavior**:

```typescript
private parseDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    return date.toISOString().split('T')[0];
  }
  // Falls back to current date as last resort
  return new Date().toISOString().split('T')[0];
}
```

**Current Handling**: ⚠️ Silently converts invalid dates to today - data corruption risk

---

### 2.5 Negative Amount Handling

**Scenario**: Import file contains negative amounts with implicit type (e.g., "-50.00" for expense)

**Code Location**: `backend/src/modules/import/import.service.ts:514-522`

```typescript
if (parsedAmount < 0) {
  txType = 'expense';
  parsedAmount = Math.abs(parsedAmount);
} else {
  txType = 'income'; // Default assumption
}
```

**Current Handling**: ⚠️ Ambiguous - positive amounts default to income, which is wrong for credit card imports

---

## 3. Partial Failures

### 3.1 Import Fails Mid-Way

**Scenario**: Importing 500 transactions, fails at transaction #250.

**Code Location**: `backend/src/modules/import/import.service.ts:121-140`

**Behavior**:

- First 249 transactions saved successfully
- Transaction 250 fails, logged to errors array
- Processing continues with 251-500

**Current Handling**: ⚠️ No rollback - partial data persists, inconsistent state

---

### 3.2 Email Sync Partial Success

**Scenario**: Email sync processes 100 emails, fails on email #50.

**Code Location**: `backend/src/modules/email/email.service.ts:269-332`

**Behavior**:

- Try-catch per email (lines 283-331)
- Individual email failures don't stop entire sync
- `parsingStatus` marked FAILED for failed emails

**Current Handling**: ✅ Good - granular error handling

---

### 3.3 OAuth Token Refresh Failure

**Scenario**: Refresh token is invalid/expired during email sync.

**Code Location**: `backend/src/modules/email/email.service.ts:513-532`

**Behavior**:

- `ensureValidToken` checks expiry, refreshes if needed
- If refresh fails: throws `BadRequestException('Refresh token not available')`
- Connection status marked ERROR

**Current Handling**: ✅ Adequate - explicit error handling

---

### 3.4 AI Service Unavailable During Categorization

**Scenario**: OpenAI API returns 503 during auto-categorization.

**Code Location**: `backend/src/modules/email/email-categorization.service.ts`

**Behavior**: Without fallback, transactions saved without categorization

**Current Handling**: ⚠️ Unknown - need to verify fallback behavior

---

## 4. Dependency Outages

### 4.1 Database Connection Lost

**Scenario**: Database becomes unavailable mid-request.

**Behavior**:

- TypeORM throws connection error
- Unhandled = 500 error to user

**Current Handling**: ❌ No retry mechanism, no circuit breaker

---

### 4.2 OpenAI API Rate Limited

**Scenario**: User has high transaction volume, hits OpenAI rate limit.

**Code Location**: `backend/src/modules/ai/ai.service.ts`

**Behavior**:

- OpenAI client has `maxRetries: 3`
- But no explicit handling of 429 responses
- Request fails after retries

**Current Handling**: ⚠️ Relies on library defaults, not actively handling rate limits

---

### 4.3 Email Provider API Failure

**Scenario**: Gmail API returns error during email fetch.

**Code Location**: `backend/src/modules/email/email.service.ts:204-366`

**Behavior**:

- Entire sync fails
- Connection status marked ERROR
- Error message stored

**Current Handling**: ✅ Fail-fast with clear error state

---

### 4.4 Storage Service Down

**Scenario**: S3/local storage unavailable when uploading transaction attachment.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:648-650`

```typescript
const storedFiles = await Promise.all(
  files.map((file) => this.storageService.storeUploadedFile(file, {...}))
);
```

**Behavior**: Throws error, transaction not updated

**Current Handling**: ❌ No fallback - attachment upload failure blocks entire operation

---

## 5. Large-Scale Data Conditions

### 5.1 Large Transaction History Query

**Scenario**: User with 100,000+ transactions requests analytics.

**Code Location**: `backend/src/modules/ai/ai.service.ts:460-472`

```typescript
const transactions = await this.transactionRepository.find({
  where: { userId, date: Between(startDate, endDate), isDeleted: false },
  relations: ['category'],
}); // No pagination!
```

**Behavior**: Loads potentially millions of records into memory

**Current Handling**: ❌ Will cause memory exhaustion or timeout

---

### 5.2 Bulk Import Size Limits

**Scenario**: User attempts to import 50,000 transactions.

**Code Location**: `backend/src/modules/import/import.service.ts`

**Behavior**:

- No explicit size limit validation
- Processes sequentially in memory
- Will timeout or exhaust memory

**Current Handling**: ❌ No protection

---

### 5.3 Large Email Sync

**Scenario**: User syncs emails for first time with no history ID - 10,000+ emails.

**Code Location**: `backend/src/modules/email/email.service.ts:221-222`

```typescript
const batchSize = parseInt(process.env.EMAIL_SYNC_BATCH_SIZE || '50', 10);
const maxPages = parseInt(process.env.EMAIL_SYNC_MAX_PAGES || '10', 10);
```

**Behavior**: Limited to 50\*10 = 500 emails max per sync

**Current Handling**: ✅ Adequate - pagination limits in place

---

### 5.4 Search with No Results

**Scenario**: User searches with wildcard that matches nothing.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:351-356`

```typescript
if (filters?.search) {
  queryBuilder.andWhere(
    '(transaction.description ILIKE :search OR category.name ILIKE :search OR account.name ILIKE :search)',
    { search: `%${filters.search}%` },
  );
}
```

**Behavior**: Returns empty array - correct behavior

**Current Handling**: ✅ Good

---

## 6. Unexpected API Responses

### 6.1 OpenAI Returns Invalid JSON

**Scenario**: AI model returns malformed response.

**Code Location**: `backend/src/modules/ai/ai.service.ts:158-161`

```typescript
const jsonMatch = responseText.match(/\{[\s\S]*\}/);
if (!jsonMatch) {
  throw new Error('Could not parse receipt data');
}
```

**Behavior**: Extracts JSON substring using regex fallback

**Current Handling**: ✅ Good - defensive parsing

---

### 6.2 Google OAuth Returns No Email

**Scenario**: Compromised OAuth flow returns empty email.

**Code Location**: `backend/src/modules/auth/auth.service.ts:1045-1048`

```typescript
if (!email) {
  this.logger.error('Google OAuth returned no email', {...});
  throw new BadRequestException('Unable to retrieve email from Google');
}
```

**Current Handling**: ✅ Good - explicit validation

---

### 6.3 Transaction Merge Target Deleted

**Scenario**: User attempts to merge transaction that was already deleted.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:891-898`

```typescript
const primaryTransaction = await transactionRepo.findOne({
  where: { id: primaryTransactionId, userId, isDeleted: false },
});

if (!primaryTransaction) {
  throw new NotFoundException('Primary transaction not found');
}
```

**Current Handling**: ✅ Good - validates existence

---

### 6.4 Category Deletion with Existing Transactions

**Scenario**: Admin deletes category that has associated transactions.

**Code Location**: Database entity `category.entity.ts`

```typescript
@ManyToOne(() => Category, (category) => category.transactions, { onDelete: 'SET NULL' })
```

**Behavior**: Category ID set to NULL, transaction data preserved

**Current Handling**: ✅ Good - soft delete with SET NULL

---

## 7. Time-Based Edge Cases

### 7.1 Password Reset Token Expiry During Request

**Scenario**: User requests password reset, waits 61 minutes (token expires 60 min), then submits.

**Code Location**: `backend/src/modules/auth/auth.service.ts:1555-1562`

```typescript
if (
  !matchedUser ||
  !matchedUser.passwordResetExpiry ||
  matchedUser.passwordResetExpiry < new Date()
) {
  throw new BadRequestException('Invalid or expired reset token');
}
```

**Current Handling**: ✅ Good - checks expiry

---

### 7.2 Demo User Not Accessed for 2+ Hours

**Scenario**: Demo user created, user doesn't interact for 2 hours.

**Code Location**: `backend/src/modules/auth/auth.service.ts:145-168`

```typescript
const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
const expiredDemoUsers = await this.userRepository.find({
  where: { isDemo: true, lastLoginAt: LessThan(twoHoursAgo) },
});
```

**Current Handling**: ✅ Good - cron job cleanup

---

### 7.3 Timezone Handling in Date Parsing

**Scenario**: User in UTC+12 uploads statement with dates.

**Code Location**: `backend/src/modules/import/import.service.ts:537-573`

**Behavior**: Uses `new Date()` which interprets in local server timezone

**Current Handling**: ⚠️ Ambiguous - could cause date shift

---

## 8. State Corruption Scenarios

### 8.1 Account Balance Inconsistency

**Scenario**: Balance update fails after transaction saved.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:227-229`

```typescript
const saved = await manager.save(transaction);
const balanceChange = input.type === TransactionType.EXPENSE ? -totalAmount : totalAmount;
await accountRepository.increment({ id: input.accountId }, 'balance', balanceChange);
```

**Behavior**: Transaction saved, balance update could fail independently

**Current Handling**: ⚠️ Both in same transaction - atomic, BUT increment could fail after save

---

### 8.2 Corrupted Encryption Key

**Scenario**: Encryption key changed, encrypted data becomes unreadable.

**Code Location**: `backend/src/modules/accounts/accounts.service.ts:280-286`

```typescript
try {
  return decrypt(account.statementPassword);
} catch (error) {
  this.logger.error(`Failed to decrypt password for account ${accountId}`, error);
  throw new InternalServerErrorException('Failed to retrieve account password...');
}
```

**Behavior**: User loses access to statement password permanently

**Current Handling**: ⚠️ No key rotation support, no recovery mechanism

---

---

## 9. Additional Edge Cases

### 9.1 Backup Code Verification Always Fails

**Scenario**: User tries to login with backup code.

**Code Location**: `backend/src/modules/auth/auth.service.ts:1414-1430`

```typescript
const backupCodeIndex = user.twoFactorBackupCodes.findIndex(async (hashedCode) => {
  return await bcrypt.compare(login2FADto.twoFactorCode, hashedCode);
});
```

**Behavior**: `findIndex` callback returns a Promise, which is always truthy. `findIndex` returns -1 always.

**Current Handling**: ❌ Backup codes never work

---

### 9.2 Proxy IP Spoofing

**Scenario**: User behind corporate proxy or load balancer.

**Code Location**: `backend/src/modules/auth/auth.controller.ts:98`

```typescript
const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
```

**Behavior**: Returns internal IP like `10.x.x.x` instead of real client IP.

**Current Handling**: ❌ No X-Forwarded-For parsing

---

### 9.3 XSS Exposes All Cached Data

**Scenario**: Malicious script injected via transaction description.

**Code Location**: `frontend/src/config/queryClient.ts:129-152`

**Behavior**: localStorage contains all cached transaction data in plaintext.

**Current Handling**: ❌ No encryption, no sanitization

---

### 9.4 Stolen Refresh Token Valid Indefinitely

**Scenario**: Attacker obtains user's refresh token.

**Code Location**: `backend/src/modules/auth/auth.service.ts:880-882`

**Behavior**: Old refresh token not invalidated on refresh.

**Current Handling**: ❌ No token rotation - token valid for 30 days

---

### 9.5 Orphaned Storage Files

**Scenario**: File deletion fails but transaction update succeeds.

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:750-756`

**Behavior**: File remains in storage, database reference removed.

**Current Handling**: ❌ No cleanup job, no retry

---

### 9.6 Demo Accounts Never Cleaned

**Scenario**: User closes browser without logging out.

**Code Location**: `backend/src/modules/auth/auth.controller.ts:398-412`

**Behavior**: `setImmediate` cleanup may never execute.

**Current Handling**: ⚠️ Relies on cron job only

---

## Summary Table

| Scenario                       | Severity | Current Handling     |
| ------------------------------ | -------- | -------------------- |
| Concurrent transaction updates | High     | ✅ Good              |
| Concurrent deletes             | High     | ⚠️ Needs lock        |
| Import partial failure         | Critical | ❌ Needs transaction |
| AI API unavailable             | Medium   | ⚠️ Unknown           |
| Database connection lost       | Critical | ❌ Needs retry       |
| Large query (100k+ records)    | Critical | ❌ Needs pagination  |
| Demo email collision           | Low      | ⚠️ Needs retry       |
| Invalid date in import         | Medium   | ⚠️ Silently converts |
| Encryption key corruption      | High     | ❌ No recovery       |
| Backup code verification       | Critical | ❌ Broken logic      |
| Proxy IP spoofing              | Medium   | ❌ No handling       |
| XSS cache exposure             | Critical | ❌ No encryption     |
| Stolen refresh token           | High     | ❌ No rotation       |
