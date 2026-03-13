# Code Review Fixes

## P0 - Critical (Security/Data Corruption/Production Outage)

### Fix 1: O(n²) Duplicate Detection - Implement SQL-Based Matching

**File**: `backend/src/modules/ai/ai.service.ts:232-341`

**Problem**: Loading all transactions into memory and doing O(n²) comparison will crash for users with many transactions.

**Fix**: Move duplicate detection to SQL with window functions:

```typescript
async detectDuplicates(userId: string, dto: DetectDuplicatesDto) {
  const threshold = dto.threshold || 60;
  const timeWindow = dto.timeWindow || 3;

  // Use SQL to find potential duplicates by amount and date
  const candidates = await this.transactionRepository
    .createQueryBuilder('t1')
    .innerJoin('t1.account', 'account')
    .leftJoin('t1.category', 'category')
    .where('t1.userId = :userId', { userId })
    .andWhere('t1.isDeleted = :isDeleted', { isDeleted: false })
    .andWhere('t1.isMerged = :isMerged', { isMerged: false })
    .andWhere(`
      EXISTS (
        SELECT 1 FROM transactions t2
        WHERE t2.userId = t1.userId
        AND t2.id != t1.id
        AND t2.isDeleted = false
        AND t2.isMerged = false
        AND ABS(t1.amount - t2.amount) < t1.amount * 0.01
        AND ABS(EXTRACT(DAY FROM t1.date - t2.date)) <= :timeWindow
      )
    `, { timeWindow })
    .setParameter('userId', userId)
    .take(1000)  // Limit to prevent huge result sets
    .getMany();

  // Only do detailed scoring on candidate matches
  // ... rest of scoring logic
}
```

---

### Fix 2: Rate Limiting Should Be Per-User

**File**: `backend/src/app.module.ts:86-92`

**Problem**: Global rate limit of 100 req/min shared by all users allows one user to DOS everyone.

**Fix**: Implement per-user throttling with Redis storage:

```typescript
import { ThrottlerModule, ThrottlerGuard, ThrottlerStorage } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nestjs/throttler-storage-redis';

ThrottlerModule.forRoot([
  {
    ttl: 60000,
    limit: 100,
    storage: new ThrottlerStorageRedisService({
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT || '6379'),
    }),
    // Use custom key generator for per-user limiting
    throttler: {
      getTracker: (req) => req.user?.id || req.ip,
    },
  },
]),
```

Or simpler approach - use NestJS built-in per-IP with higher limit:

```typescript
ThrottlerModule.forRoot([
  {
    name: 'short',
    ttl: 10000,  // 10 seconds
    limit: 20,   // 20 requests per 10 seconds per IP
  },
  {
    name: 'medium',
    ttl: 60000,  // 1 minute
    limit: 100,  // 100 requests per minute per IP
  },
]),
```

---

### Fix 3: Add Idempotency Keys to Transaction Creation

**File**: `backend/src/modules/transactions/transactions.service.ts:99-111`

**Problem**: Request timeout after create but before response causes duplicate transactions on retry.

**Fix**:

```typescript
async create(userId: string, createDto: CreateTransactionDto, idempotencyKey?: string): Promise<Transaction> {
  // Check for existing operation with this idempotency key
  if (idempotencyKey) {
    const existing = await this.transactionRepository.findOne({
      where: {
        userId,
        metadata: { idempotencyKey } as any,
      },
    });
    if (existing) {
      return this.serializeTransactionView(existing);
    }
  }

  const createdIds = await this.dataSource.transaction(async (manager) => {
    const saved = await this.createCanonicalInManager(manager, userId, {
      ...createDto,
      source: TransactionSource.MANUAL,
      metadata: {
        ...createDto.metadata,
        idempotencyKey,
      },
    });
    return [saved.id];
  });

  const [created] = await this.loadTransactionsForSideEffects(userId, createdIds);
  await this.runPostCreateSideEffects(userId, [created]);
  return this.serializeTransactionView(created) as unknown as Transaction;
}
```

Add idempotency key to DTO and controller.

---

## P1 - Major (Performance/Reliability Risks)

### Fix 4: Fix N+1 Query in serializeTransactionView

**File**: `backend/src/modules/transactions/transactions.service.ts:1238-1287`

**Problem**: Each transaction makes separate query for audit logs.

**Fix**: Use batch method consistently:

```typescript
// In findAll method, use serializeTransactionViewWithData instead
const transactions = await queryBuilder.getMany();

// Use batch fetch (already implemented)
const auditLogsMap = await this.batchFetchAuditLogs(transactionIds);

// Serialize with pre-fetched data
return Promise.all(
  transactions.map((transaction) =>
    this.serializeTransactionViewWithData(
      transaction,
      auditLogsMap.get(transaction.id) || [],
      documentSummariesMap.get(transaction.statementId) || null,
    ),
  ),
);
```

For single transaction lookups, add batch capability:

```typescript
async findOne(id: string, userId: string) {
  const transaction = await this.transactionRepository.findOne({
    where: { id, userId, isDeleted: false },
    relations: ['account', 'category', 'tags', 'lineItems', 'lineItems.category'],
  });

  if (!transaction) throw new NotFoundException('Transaction not found');

  // Batch fetch audit logs even for single transaction (for consistency)
  const auditLogsMap = await this.batchFetchAuditLogs([id]);

  return this.serializeTransactionViewWithData(
    transaction,
    auditLogsMap.get(transaction.id) || [],
    null,
  );
}
```

---

### Fix 5: Add Retry Logic to OpenAI API Calls

**File**: `backend/src/modules/ai/ai.service.ts`

**Problem**: No retry on transient failures.

**Fix**: Use axios-retry or implement custom retry:

```typescript
import axios from 'axios';
import axiosRetry from 'axios-retry';

// In constructor, after creating OpenAI client:
axiosRetry(axios, {
  retries: 3,
  retryDelay: (retryCount) => retryCount * 1000,
  retryCondition: (error) => {
    return (
      error.response?.status === 429 || // Rate limit
      error.response?.status >= 500 || // Server error
      error.code === 'ECONNRESET'
    ); // Network error
  },
});

// For OpenAI SDK specifically, add retry configuration:
const completion = await this.openai.chat.completions.create({
  model: this.model,
  messages: [{ role: 'user', content: prompt }],
  max_retries: 3, // OpenAI SDK supports this
});
```

---

### Fix 6: Implement Demo User Cleanup Job

**File**: `backend/src/modules/auth/auth.service.ts`

**Problem**: Demo users accumulate indefinitely.

**Fix**: Add scheduled job:

```typescript
import { Cron, CronExpression } from '@nestjs/schedule';

@Cron(CronExpression.EVERY_HOUR)
async cleanupExpiredDemoUsers() {
  const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

  const expiredDemoUsers = await this.userRepository.find({
    where: {
      isDemo: true,
      lastLoginAt: LessThan(twoHoursAgo),
    },
    select: ['id', 'email'],
  });

  for (const user of expiredDemoUsers) {
    try {
      await this.cleanupDemoUserData(user.id, user.email, 'expired');
    } catch (error) {
      this.logger.error(`Failed to cleanup demo user ${user.id}`, error);
      // Don't throw - continue with other users
    }
  }

  this.logger.log(`Cleaned up ${expiredDemoUsers.length} expired demo users`);
}
```

---

### Fix 7: Validate Transaction Type at Runtime

**File**: `backend/src/modules/transactions/transactions.service.ts:140-142`

**Problem**: Using `as` cast allows invalid types through.

**Fix**:

```typescript
// Add validation at start of createCanonicalInManager
if (!Object.values(TransactionType).includes(input.type)) {
  throw new BadRequestException(`Invalid transaction type: ${input.type}`);
}

// Same for update
if (updateDto.type !== undefined && !Object.values(TransactionType).includes(updateDto.type)) {
  throw new BadRequestException(`Invalid transaction type: ${updateDto.type}`);
}
```

---

## P2 - Moderate (Maintainability/Design Issues)

### Fix 8: Extract Magic Numbers to Constants

**File**: Create `shared/constants/transaction.constants.ts`

```typescript
export const TRANSACTION_CONSTANTS = {
  MAX_LIMIT: 1000,
  DEFAULT_LIMIT: 50,
  AUDIT_LOG_LIMIT: 25,
  MERGE_TIME_LIMIT_DAYS: 30,
} as const;

export const RATE_LIMIT_CONSTANTS = {
  DEFAULT_TTL: 60000,
  DEFAULT_LIMIT: 100,
} as const;

export const AI_CONSTANTS = {
  DEFAULT_TEMPERATURE: 0.3,
  RECEIPT_TEMPERATURE: 0.2,
  INSIGHTS_TEMPERATURE: 0.7,
  DEFAULT_MAX_TOKENS: 500,
} as const;
```

---

### Fix 9: Fix Bulk Delete Race Condition

**File**: `backend/src/modules/transactions/transactions.service.ts:577-585`

**Problem**: Parallel deletes can cause partial failures.

**Fix**:

```typescript
async bulkRemove(userId: string, ids: string[]) {
  const uniqueIds = [...new Set(ids)];

  // Process sequentially with error collection
  const results = [];
  const errors = [];

  for (const id of uniqueIds) {
    try {
      const result = await this.remove(id, userId);
      results.push(result);
    } catch (error) {
      errors.push({ id, error: error.message });
    }
  }

  return {
    deletedCount: results.length,
    ids: results.map((result: any) => result.id),
    errors: errors.length > 0 ? errors : undefined,
  };
}
```

---

### Fix 10: Add Input Sanitization for AI Prompts

**File**: `backend/src/modules/ai/ai.service.ts`

**Problem**: User input directly interpolated into prompts.

**Fix**:

```typescript
private sanitizeForPrompt(input: string): string {
  return input
    .replace(/[<>]/g, '')  // Remove potential HTML
    .replace(/\{|\}/g, '')  // Remove template syntax
    .slice(0, 1000);        // Limit length
}

// Then use:
const prompt = `...
- Description: ${this.sanitizeForPrompt(dto.description)}
- Amount: ${dto.amount}
`;
```

---

### Fix 11: Improve Error Logging (Don't Leak Internal Details)

**File**: `backend/src/modules/ai/ai.service.ts:104-106`

**Problem**: Error messages expose internal details.

**Fix**:

```typescript
} catch (error) {
  // Log full error internally
  this.logger.error('Failed to categorize transaction', {
    error: error.message,
    stack: error.stack,
    userId,
    amount: dto.amount,
  });

  // Return generic message to user
  throw new BadRequestException('Failed to categorize transaction. Please try again.');
}
```

---

### Fix 12: Add Cache Failure Warning

**File**: `backend/src/common/services/cache.service.ts`

**Problem**: Cache failures silently return null.

**Fix**:

```typescript
async get<T>(key: string): Promise<T | null> {
  try {
    const result = await this.cacheManager.get<T>(key);
    return result !== undefined ? result : null;
  } catch (error) {
    this.logger.error(`Cache get error for key ${key}`, error);
    // Add metric for cache failures
    this.metricsService.increment('cache.get.error');
    return null;  // But this is expected - cache is optional
  }
}

// Add isFromCache flag
async get<T>(key: string): Promise<{ data: T | null; fromCache: boolean }> {
  try {
    const result = await this.cacheManager.get<T>(key);
    return {
      data: result !== undefined ? result : null,
      fromCache: result !== undefined
    };
  } catch (error) {
    this.logger.warn(`Cache unavailable for key ${key}, falling back to source`);
    return { data: null, fromCache: false };
  }
}
```

---

## P3 - Minor (Style/Readability)

### Fix 13: Remove Type Coercion with `any`

**File**: `backend/src/modules/transactions/transactions.service.ts:47`

```typescript
// Change:
type: any;

// To:
type: TransactionType;
```

---

### Fix 14: Add Frontend Error Notification for Optimistic Updates

**File**: `frontend/src/hooks/useCrud.ts:82-88`

```typescript
onError: (err, newItem, context) => {
  if (context?.previousData) {
    queryClient.setQueryData([queryKey, queryParams], context.previousData);
  }
  toast.error('Failed to create item. Please try again.');
};
```

---

### Fix 15: Disable Service Worker in Development

**File**: `frontend/src/main.tsx:27`

```typescript
// Only register service worker in production
if (import.meta.env.PROD) {
  registerServiceWorker({...});
}
```

---

## Summary

| Priority | Issues Fixed | Complexity |
| -------- | ------------ | ---------- |
| P0       | 3            | High       |
| P1       | 4            | Medium     |
| P2       | 5            | Medium     |
| P3       | 3            | Low        |

**Total**: 15 concrete fixes addressing the most critical production issues.
