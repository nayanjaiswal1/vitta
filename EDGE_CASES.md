# Edge Cases and Failure Scenarios

## 1. Concurrency Issues

### 1.1 Simultaneous Transaction Updates

**Scenario**: User opens transaction in two browser tabs, edits both, saves both

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:456-541`

**Behavior**:

- First request acquires pessimistic lock, updates successfully
- Second request waits for lock, then reads already-modified data
- Version check fails (expectedVersion no longer matches)
- User gets "Transaction has been updated since you last loaded it" error

**Mitigation**: Already implemented with version checking. User must refresh and retry.

### 1.2 Bulk Delete Race Condition

**Scenario**: User deletes same transaction twice rapidly via bulk delete

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:577-585`

```typescript
async bulkRemove(userId: string, ids: string[]) {
  const uniqueIds = [...new Set(ids)];
  const results = await Promise.all(uniqueIds.map((id) => this.remove(id, userId)));
  // Each remove() runs in parallel - no coordination
}
```

**Behavior**: Race between checking existence and deletion. First succeeds, second throws NotFoundException. Partial failure possible.

**Mitigation**: Should use transaction with proper locking.

### 1.3 Demo User Email Collision

**Scenario**: Two demo logins at exact same millisecond

**Code Location**: `backend/src/modules/auth/auth.service.ts:247-249`

```typescript
const timestamp = Date.now();
const randomSuffix = Math.floor(Math.random() * 10000);
const demoEmail = `demo_${timestamp}_${randomSuffix}@fms.app`;
```

**Behavior**: Small chance (1 in 10,000) of collision at same millisecond. Would cause unique constraint violation.

**Mitigation**: Add UUID to email or use database sequence.

---

## 2. Malformed Inputs

### 2.1 Invalid Transaction Type

**Scenario**: API receives transaction with type = "invalid_type"

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:143`

```typescript
type: input.type as Transaction['type'],  // Direct cast without validation
```

**Behavior**: TypeScript cast bypasses runtime validation. If invalid string reaches database, enum column rejects with database error.

**Edge Case**: If enum changes in future, existing data becomes unreadable.

### 2.2 Negative Amount Handling

**Scenario**: User sends amount = -100 for expense

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:140-142`

```typescript
amount: totalAmount,  // No validation that amount is positive
```

**Behavior**: Negative expense doubles as negative (adds to balance instead of subtracting).

**Current**: The business logic assumes type determines sign:

```typescript
const balanceChange = input.type === TransactionType.EXPENSE ? -totalAmount : totalAmount;
```

If type is EXPENSE but amount is negative, balance increases instead of decreases.

### 2.3 SQL Injection via Search Filter

**Scenario**: User searches with malicious ILIKE pattern

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:326-330`

```typescript
if (filters?.search) {
  queryBuilder.andWhere(
    '(transaction.description ILIKE :search OR category.name ILIKE :search OR account.name ILIKE :search)',
    { search: `%${filters.search}%` }, // Parameterized - SAFE
  );
}
```

**Status**: Parameterized query - properly protected.

### 2.4 Very Long Description

**Scenario**: User provides description > database column limit

**Code Location**: `backend/src/database/entities/transaction.entity.ts:87-88`

```typescript
@Column()
description: string;  // No length constraint defined
```

**Behavior**: Database accepts, but may cause issues with indexing or display.

### 2.5 Future-dated Transactions

**Scenario**: User creates transaction with date = 2050-01-01

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:144`

```typescript
date: input.date,  // No date validation
```

**Behavior**: Accepted, but may cause issues with reporting periods, budget calculations.

---

## 3. Partial Failures

### 3.1 Transaction Create Succeeds, Side Effect Fails

**Scenario**: Transaction created but audit log job fails

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:520-537`

```typescript
await this.transactionJobsQueue.add(
  'audit-log',
  { ... } as AuditLogJob,
  {
    attempts: 3,  // Retry configured
    backoff: { type: 'exponential', delay: 2000 },
  },
);
```

**Behavior**: Transaction committed, audit log queued with retries. If all retries fail, transaction exists without audit trail - **data integrity issue**.

**Mitigation**: Consider using transactional outbox pattern.

### 3.2 Balance Update Fails After Transaction Save

**Scenario**: Transaction saved but account balance increment fails

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:201-203`

```typescript
const saved = await manager.save(transaction);
const balanceChange = input.type === TransactionType.EXPENSE ? -totalAmount : totalAmount;
await accountRepository.increment({ id: input.accountId }, 'balance', balanceChange);
```

**Behavior**: All within transaction - if balance update fails, entire transaction rolls back. **Safe**.

### 3.3 Multi-item Transaction Partial Save

**Scenario**: Creating transaction with 10 line items, item 5 fails

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:188-199`

```typescript
if (input.lineItems?.length) {
  const lineItems = input.lineItems.map(...)
  await manager.save(lineItems);  // All or nothing within transaction
}
```

**Behavior**: Within transaction - safe. Either all line items saved or none.

### 3.4 OAuth State Validation Failure

**Scenario**: User initiates OAuth, waits 15 minutes, completes flow

**Code Location**: `backend/src/modules/auth/auth.service.ts:885-910`

```typescript
private validateOAuthState(state: string): void {
  const MAX_STATE_AGE = 10 * 60 * 1000; // 10 minutes
  if (stateAge > MAX_STATE_AGE) {
    throw new BadRequestException('OAuth state has expired...');
  }
}
```

**Behavior**: After 10 minutes, authentication fails. User must restart OAuth flow.

---

## 4. Dependency Outages

### 4.1 Database Connection Lost Mid-Request

**Scenario**: Database becomes unavailable during transaction creation

**Behavior**:

- Connection pool exhaustion
- Requests time out
- Health check should detect

**Mitigation**: Implement circuit breaker pattern for database.

### 4.2 Redis Cache Unavailable

**Scenario**: Redis goes down after transaction service starts

**Code Location**: `backend/src/common/services/cache.service.ts`

**Behavior**: All cache operations silently return null. System continues but without caching - **performance degradation**.

### 4.3 OpenAI API Unavailable

**Scenario**: OpenAI API returns 500 or times out

**Code Location**: `backend/src/modules/ai/ai.service.ts:86-106`

```typescript
try {
  const completion = await this.openai.chat.completions.create({...});
} catch (error) {
  throw new BadRequestException('Failed to categorize transaction: ' + error.message);
}
```

**Behavior**: User gets error, cannot use AI features. No retry.

### 4.4 Email Service Down

**Scenario**: Email provider (SendGrid/etc) returns error

**Code Location**: `backend/src/modules/auth/auth.service.ts:178-186`

```typescript
try {
  await this.mailService.sendVerificationEmail(...);
} catch (error) {
  // Log error but don't fail registration
  this.logger.error('Failed to send verification email', ...);
}
```

**Behavior**: Registration succeeds but user doesn't get verification email. Can resend later.

---

## 5. Large-Scale Data Conditions

### 5.1 User with 100,000+ Transactions

**Scenario**: Power user with years of data runs duplicate detection

**Code Location**: `backend/src/modules/ai/ai.service.ts:238-242`

```typescript
const allTransactions = await this.transactionRepository.find({
  where: { userId, isDeleted: false, isMerged: false },
  // Loads ALL into memory
});

// O(n²) comparison
for (let i = 0; i < allTransactions.length; i++) {
  for (let j = i + 1; j < allTransactions.length; j++) {
```

**Behavior**:

- Loads 100K transactions into memory
- 100K × 100K / 2 = 5 billion comparisons
- Will timeout or crash

**Edge Case**: Memory exhaustion, request timeout.

### 5.2 Pagination Limit Bypass

**Scenario**: Attacker sends `limit: 1000000`

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:337-338`

```typescript
const MAX_LIMIT = 1000;
queryBuilder.take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT));
```

**Status**: Protected with MAX_LIMIT = 1000.

### 5.3 Very Large Batch Import

**Scenario**: User imports 10,000 transactions via CSV

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:207-228`

```typescript
async createBatchFromIngestion(inputs: CanonicalTransactionCreateInput[]) {
  const createdIds = await this.dataSource.transaction(async (manager) => {
    for (const input of inputs) {  // Sequential processing
      const saved = await this.createCanonicalInManager(manager, userId, input, accountCache);
    }
  });
}
```

**Behavior**: Sequential processing, 10K items will be slow. No progress tracking.

### 5.4 Account with Extremely High Balance

**Scenario**: Amount exceeds decimal precision

**Code Location**: `backend/src/database/entities/transaction.entity.ts:90-91`

```typescript
@Column({ type: 'decimal', precision: 15, scale: 2 })
amount: number;
```

**Edge Case**: Max value is 999,999,999,999,999.99 (15 digits). Overflow would fail at database level.

---

## 6. Unexpected API Responses

### 6.1 OpenAI Returns Malformed JSON

**Scenario**: AI response is not valid JSON

**Code Location**: `backend/src/modules/ai/ai.service.ts:150-155`

```typescript
try {
  parsedData = JSON.parse(jsonMatch[0]);
} catch (parseError) {
  throw new Error('Could not parse receipt data: invalid JSON');
}
```

**Behavior**: Parse error, user gets error message.

### 6.2 OpenAI Returns Empty Response

**Scenario**: AI API returns no content

**Code Location**: `backend/src/modules/ai/ai.service.ts:94-95`

```typescript
const suggestedCategoryName = completion.choices[0]?.message?.content?.trim();
const matchedCategory = categories.find(...);
```

**Behavior**: Returns "Uncategorized" with low confidence. Handles gracefully.

### 6.3 JWT Token Malformed

**Scenario**: User manipulates JWT payload

**Code Location**: `backend/src/common/guards/jwt-auth.guard.ts`

**Behavior**: JWT validation fails, UnauthorizedException.

### 6.4 Database Returns Duplicate IDs

**Scenario**: Bug in query returns same transaction twice

**Code Location**: `backend/src/modules/transactions/transactions.service.ts:341`

```typescript
const transactions = await queryBuilder.getMany();
```

**Behavior**: Duplicates would cause display issues. No deduplication.

---

## 7. Time-Based Edge Cases

### 7.1 Leap Year Date Handling

**Scenario**: Transaction date = 2024-02-29 (valid), then user views in non-leap year

**Behavior**: Date stored correctly, should display fine.

### 7.2 Timezone Differences

**Scenario**: User in UTC+8 creates transaction at midnight local time

**Code Location**: `backend/src/database/entities/transaction.entity.ts:96-97`

```typescript
@Column({ type: 'date' })
date: Date;  // Stored as date without timezone
```

**Edge Case**: Date may shift when viewed in different timezone.

### 7.3 Year 2038 Problem (32-bit systems)

**Scenario**: Timestamps stored in 32-bit int

**Behavior**: TypeScript Date and PostgreSQL handle dates beyond 2038 correctly.

### 7.4 Token Expiry During Use

**Scenario**: User starts long operation, access token expires mid-way

**Behavior**: Request fails with 401. Should implement token refresh interceptor.

---

## 8. Security Edge Cases

### 8.1 Token Reuse After Password Change

**Scenario**: User changes password, old tokens should be invalidated

**Code Location**: `backend/src/modules/auth/auth.service.ts:1539-1546`

Only resets password, doesn't revoke sessions.

**Edge Case**: User's old access token remains valid until natural expiry.

### 8.2 Demo User Escalation

**Scenario**: Attacker tries to access demo user's data from regular account

**Behavior**: Ownership checks should prevent. Not tested.

### 8.3 CSRF via OAuth State

**Scenario**: Attacker crafts malicious OAuth state parameter

**Code Location**: `backend/src/modules/auth/auth.service.ts:885-910`

**Status**: State validated with timestamp and expiration. Protected.

---

## 9. Recovery Scenarios

### 9.1 App Crash During Transaction Save

**Scenario**: Server crashes after `manager.save()` but before commit

**Behavior**: Transaction rolled back by database. No partial state.

### 9.2 Orphaned Demo Users

**Scenario**: User closes browser without logging out

**Behavior**: Demo user remains until manual cleanup. No automatic expiry.

### 9.3 Stuck Jobs in Queue

**Scenario**: Bull queue job never completes, stuck in delayed state

**Behavior**: Will retry based on configuration. Could accumulate stuck jobs without monitoring.

---

## Summary of Unhandled Edge Cases

| Edge Case                         | Severity | Currently Handled |
| --------------------------------- | -------- | ----------------- |
| O(n²) duplicate detection         | Critical | No                |
| Token reuse after password change | Major    | No                |
| Demo user cleanup                 | Major    | No                |
| Negative amount on expense        | Major    | No                |
| OAuth state replay                | Low      | Yes               |
| Cache failure silent              | Moderate | No                |
| N+1 audit log queries             | Moderate | Partial           |
| Very large batch imports          | Moderate | No                |
