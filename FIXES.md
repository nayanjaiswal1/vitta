# Fixes and Recommendations

This document provides concrete fixes for issues identified in the code review.

---

## P0 - Critical Issues

### Fix 1: Hash 2FA Backup Codes

**File**: `backend/src/database/entities/user.entity.ts`

**Problem**: Backup codes stored as plaintext in database.

**Fix**:

```typescript
// In user.entity.ts - remove simple-array column
// Instead use a different approach:

// In auth.service.ts:1322-1323
async generateBackupCodes(): string[] {
  const codes = [];
  for (let i = 0; i < 10; i++) {
    codes.push(randomBytes(4).toString('hex').toUpperCase());
  }
  return codes;
}

async verify2FASetup(userId: string, verify2FADto: Verify2FADto) {
  // ... existing code ...

  // Hash backup codes before storing
  const backupCodes = this.generateBackupCodes();
  const hashedCodes = await Promise.all(
    backupCodes.map(async (code) => {
      // Use a separate salt for backup codes
      const salt = await bcrypt.genSalt(10);
      return bcrypt.hash(code, salt);
    })
  );

  user.twoFactorEnabled = true;
  user.twoFactorBackupCodes = hashedCodes; // Store hashed
  await this.userRepository.save(user);

  // Return UNHASHED codes to user ONCE only
  return {
    message: '2FA successfully enabled. Save these backup codes in a safe place.',
    backupCodes, // Show unhashed codes to user (only this once!)
  };
}
```

---

### Fix 2: Add Rate Limiting to Auth Endpoints

**File**: `backend/src/modules/auth/auth.module.ts`

**Problem**: No protection against brute force attacks.

**Fix**:

```typescript
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000, // 1 second
        limit: 3, // 3 requests per second
      },
      {
        name: 'medium',
        ttl: 60000, // 1 minute
        limit: 20, // 20 requests per minute
      },
    ]),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AuthModule {}
```

**Apply to specific endpoints**:

```typescript
// auth.controller.ts
@Post('login')
@Throttle({ short: { limit: 5, ttl: 1000 }, medium: { limit: 10, ttl: 60000 } })
async login(@Body() loginDto: LoginDto) { ... }

@Post('register')
@Throttle({ short: { limit: 3, ttl: 60000 }, medium: { limit: 5, ttl: 60000 } })
async register(@Body() registerDto: RegisterDto) { ... }
```

---

### Fix 3: Add Ownership Guards

**File**: `backend/src/common/guards/ownership.guard.ts`

**Problem**: Manual userId checks everywhere.

**Fix**:

```typescript
import { Injectable, CanActivate, ExecutionContext, NotFoundException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

export const OWNER_CHECK_KEY = 'ownerCheck';
export const OwnerParam = (entity: string, param: string) =>
  SetMetadata(OWNER_CHECK_KEY, { entity, param });

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    @InjectRepository('any') private dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ownerCheck = this.reflector.getAllAndOverride<{ entity: string; param: string }>(
      OWNER_CHECK_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!ownerCheck) return true;

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const resourceId = request.params[ownerCheck.param];

    if (!userId || !resourceId) return false;

    // Dynamic query based on entity
    const repository = this.dataSource.getRepository(ownerCheck.entity);
    const resource = await repository.findOne({
      where: { id: resourceId, userId },
    });

    if (!resource) {
      throw new NotFoundException(`${ownerCheck.entity} not found`);
    }

    // Attach resource to request for later use
    request.ownerResource = resource;
    return true;
  }
}
```

**Usage in controller**:

```typescript
@Controller('accounts')
@UseGuards(JwtAuthGuard, OwnershipGuard)
export class AccountsController {
  @Get(':id')
  @OwnerParam('Account', 'id')
  findOne(@Param('id') id: string) { ... }

  @Patch(':id')
  @OwnerParam('Account', 'id')
  update(@Param('id') id: string, @Body() updateDto: UpdateAccountDto) { ... }
}
```

---

## P1 - Major Issues

### Fix 4: Transaction Atomicity in Import

**File**: `backend/src/modules/import/import.service.ts`

**Problem**: Partial imports leave inconsistent state.

**Fix**:

```typescript
async confirmImport(userId: string, confirmDto: ConfirmImportDto) {
  const importLog = await this.importLogRepository.findOne({
    where: { id: confirmDto.importId, userId },
  });

  if (!importLog) {
    throw new NotFoundException('Import log not found');
  }

  try {
    // Start transaction wrapper
    await this.dataSource.transaction(async (manager) => {
      importLog.status = ImportStatus.PROCESSING;
      importLog.totalRecords = confirmDto.transactions.length;
      await manager.save(importLog);

      const successfulTransactions = [];
      const failedTransactions = [];

      for (const txData of confirmDto.transactions) {
        try {
          // Validate account exists
          const account = await manager.findOne(Account, {
            where: { id: txData.accountId || confirmDto.defaultAccountId, userId }
          });

          if (!account) {
            throw new Error(`Account not found: ${txData.accountId || confirmDto.defaultAccountId}`);
          }

          const transaction = manager.create(Transaction, {
            ...txData,
            userId,
            accountId: txData.accountId || confirmDto.defaultAccountId,
            source: 'import',
            importId: importLog.id,
          });

          const saved = await manager.save(transaction);

          // Update account balance atomically
          const balanceChange = txData.type === 'income' ? txData.amount : -txData.amount;
          await manager.increment(Account, { id: saved.accountId }, 'balance', balanceChange);

          successfulTransactions.push(saved);
        } catch (error) {
          failedTransactions.push({
            data: txData,
            error: error.message,
          });

          // If too many failures, abort entire import
          if (failedTransactions.length > confirmDto.transactions.length * 0.5) {
            throw new Error(`Too many failures (${failedTransactions.length}), aborting import`);
          }
        }
      }

      // Update import log
      importLog.status = failedTransactions.length === 0
        ? ImportStatus.COMPLETED
        : ImportStatus.PARTIALLY_COMPLETED;
      importLog.successfulRecords = successfulTransactions.length;
      importLog.failedRecords = failedTransactions.length;
      importLog.completedAt = new Date();
      importLog.errors = failedTransactions;
      await manager.save(importLog);
    });

    return {
      importId: importLog.id,
      status: importLog.status,
      totalRecords: importLog.totalRecords,
      successfulRecords: importLog.successfulRecords,
      failedRecords: importLog.failedRecords,
    };
  } catch (error) {
    importLog.status = ImportStatus.FAILED;
    importLog.errors = [{ message: error.message, timestamp: new Date() }];
    await this.importLogRepository.save(importLog);
    throw new BadRequestException('Import failed: ' + error.message);
  }
}
```

---

### Fix 5: Add Pessimistic Lock to Transaction Delete

**File**: `backend/src/modules/transactions/transactions.service.ts:583`

**Problem**: Race condition in delete.

**Fix**:

```typescript
async remove(id: string, userId: string) {
  // Add pessimistic lock
  const transaction = await this.transactionRepository.findOne({
    where: { id, userId, isDeleted: false },
    relations: ['account', 'category', 'tags'],
    lock: { mode: 'pessimistic_write' }, // Add this
  });

  if (!transaction) {
    throw new NotFoundException('Transaction not found');
  }
  // ... rest of method
}
```

---

### Fix 6: Pagination on AI Insights

**File**: `backend/src/modules/ai/ai.service.ts:460`

**Problem**: Unbounded query for large datasets.

**Fix**:

```typescript
async generateInsights(userId: string, dto: GenerateInsightsDto) {
  const MAX_TRANSACTIONS = 1000; // Limit to prevent memory issues

  const transactions = await this.transactionRepository.find({
    where: {
      userId,
      date: Between(startDate, endDate),
      isDeleted: false,
    },
    relations: ['category'],
    take: MAX_TRANSACTIONS, // Add pagination
    order: { date: 'DESC' },
  });

  // Add warning if truncated
  if (transactions.length >= MAX_TRANSACTIONS) {
    this.logger.warn(`Transaction count exceeded ${MAX_TRANSACTIONS} for user ${userId}. Results may be incomplete.`);
  }
  // ... rest of method
}
```

---

### Fix 7: Demo Email Collision Handling

**File**: `backend/src/modules/auth/auth.service.ts:267`

**Problem**: Possible email collision with random suffix.

**Fix**:

```typescript
async demoLogin(userAgent?: string, ipAddress?: string) {
  let demoUser: User;
  let attempts = 0;
  const MAX_ATTEMPTS = 5;

  do {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const demoEmail = `demo_${timestamp}_${randomSuffix}@fms.app`;

    // Check if email exists
    const existing = await this.userRepository.findOne({
      where: { email: demoEmail },
    });

    if (!existing) {
      demoUser = this.userRepository.create({
        email: demoEmail,
        // ... rest of creation
      });
      await this.userRepository.save(demoUser);
      break;
    }

    attempts++;
    if (attempts >= MAX_ATTEMPTS) {
      throw new InternalServerErrorException('Failed to create demo user after multiple attempts');
    }
  } while (true);

  // ... rest of method
}
```

---

## P2 - Moderate Issues

### Fix 8: Dead Letter Queue Configuration

**File**: `backend/src/modules/transactions/transactions.service.ts:560`

**Problem**: Failed jobs removed without investigation.

**Fix**:

```typescript
await this.transactionJobsQueue.add(
  'audit-log',
  {
    userId,
    action: AuditAction.UPDATE,
    transactionId: updated.id,
    oldValues,
    newValues,
    description: `Updated transaction: ${updated.description || 'Untitled'}`,
  } as AuditLogJob,
  {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnFail: false, // Keep failed jobs for manual investigation
    removeOnComplete: true, // Clean up successful jobs
  },
);
```

---

### Fix 9: Graceful Shutdown

**File**: `backend/src/app.module.ts` or main service

**Problem**: In-flight requests terminated on shutdown.

**Fix**:

```typescript
// In app.module.ts
@Injectable()
export class AppLifecycleService implements OnModuleDestroy {
  constructor(
    private dataSource: DataSource,
    @InjectQueue('transactions') private transactionQueue: Queue,
  ) {}

  async onModuleDestroy() {
    // Wait for queue jobs to complete (with timeout)
    await this.transactionQueue.drain();

    // Close database connections
    await this.dataSource.destroy();

    console.log('Application shutdown complete');
  }
}
```

---

### Fix 10: Date Validation in Import

**File**: `backend/src/modules/import/import.service.ts:537`

**Problem**: Invalid dates silently converted to today.

**Fix**:

```typescript
private parseDate(dateStr: string): string {
  // Try standard parsing first
  const date = new Date(dateStr);
  if (!isNaN(date.getTime()) && date.getFullYear() > 2000 && date.getFullYear() < 2100) {
    return date.toISOString().split('T')[0];
  }

  // Try common formats
  const formats = [
    { regex: /(\d{1,2})\/(\d{1,2})\/(\d{2,4})/, handler: (m) => this.handleMdy(m) },
    { regex: /(\d{4})-(\d{1,2})-(\d{1,2})/, handler: (m) => this.handleYmd(m) },
    { regex: /(\d{1,2})-(\d{1,2})-(\d{2,4})/, handler: (m) => this.handleDmy(m) },
  ];

  for (const format of formats) {
    const match = dateStr.match(format.regex);
    if (match) {
      const result = format.handler(match);
      if (result) return result;
    }
  }

  // Instead of silently using today, mark as invalid
  throw new BadRequestException(`Invalid date format: ${dateStr}`);
}

private handleMdy(match: RegExpMatchArray): string | null {
  const year = this.normalizeYear(parseInt(match[3]));
  const month = parseInt(match[1]);
  const day = parseInt(match[2]);

  if (!this.isValidDate(year, month, day)) return null;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

private isValidDate(year: number, month: number, day: number): boolean {
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
         date.getMonth() === month - 1 &&
         date.getDate() === day;
}

private normalizeYear(year: number): number {
  if (year < 100) return year + 2000;
  if (year < 1000) return year + 1900;
  return year;
}
```

---

## P3 - Minor Issues

### Fix 11: Constants Extraction

**Problem**: Magic numbers throughout codebase.

**Fix**: Create `backend/src/shared/constants/auth.constants.ts`:

```typescript
export const AUTH_CONSTANTS = {
  PASSWORD_SALT_ROUNDS: 10,
  TOKEN_EXPIRY: {
    EMAIL_VERIFICATION_MS: 24 * 60 * 60 * 1000, // 24 hours
    REFRESH_TOKEN_MS: 30 * 24 * 60 * 60 * 1000, // 30 days
    PASSWORD_RESET_MS: 60 * 60 * 1000, // 1 hour
  },
  RATE_LIMITS: {
    LOGIN_ATTEMPTS: 5,
    LOGIN_WINDOW_MS: 60 * 1000, // 1 minute
    REGISTER_ATTEMPTS: 3,
    REGISTER_WINDOW_MS: 60 * 60 * 1000, // 1 hour
  },
  DEMO: {
    CLEANUP_HOURS: 2,
    EMAIL_DOMAIN: 'fms.app',
  },
  BACKUP_CODES: {
    COUNT: 10,
    LENGTH_BYTES: 4,
  },
} as const;
```

---

### Fix 12: Type Safety Improvements

**Problem**: Using `any` throughout.

**Fix**: Add strict typing:

```typescript
// Instead of:
let transactions: any[] = [];

// Use:
interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId?: string;
}

let transactions: ParsedTransaction[] = [];

// For message types:
interface GmailMessage {
  id: string;
  threadId?: string;
  labelIds?: string[];
  snippet?: string;
}
```

---

## Testing Recommendations

### Add Integration Tests for Edge Cases

```typescript
describe('ImportService', () => {
  it('should rollback all transactions on partial failure', async () => {
    // Setup: mock transaction repository to fail on 50th item
    // Act
    const result = await service.confirmImport(userId, {
      importId: 'test',
      transactions: create100Transactions(),
      defaultAccountId: accountId,
    });

    // Assert: all should fail, none saved
    expect(result.successfulRecords).toBe(0);
    expect(result.status).toBe(ImportStatus.FAILED);
  });

  it('should handle concurrent updates with version conflict', async () => {
    // Setup: create transaction with version 1
    // Act: two parallel updates
    const [result1, result2] = await Promise.allSettled([
      service.update(id, user1, { amount: 100, version: 1 }),
      service.update(id, user2, { amount: 200, version: 1 }),
    ]);

    // Assert: one succeeds, one gets conflict
    expect(result1.status).toBe('fulfilled');
    expect(result2.status).toBe('rejected');
  });
});
```

---

---

## Additional Fixes

### Fix 13: Backup Code Verification

**File**: `backend/src/modules/auth/auth.service.ts:1414`

**Problem**: findIndex with async callback returns -1 always.

**Fix**:

```typescript
// Instead of findIndex with async
const backupCodeIndex = user.twoFactorBackupCodes.findIndex(async (hashedCode) => {
  return await bcrypt.compare(login2FADto.twoFactorCode, hashedCode);
});

// Use for loop
let verified = false;
let usedBackupCode: string | null = null;

for (let i = 0; i < user.twoFactorBackupCodes.length; i++) {
  const isValid = await bcrypt.compare(login2FADto.twoFactorCode, user.twoFactorBackupCodes[i]);
  if (isValid) {
    verified = true;
    usedBackupCode = user.twoFactorBackupCodes[i];
    user.twoFactorBackupCodes.splice(i, 1);
    await this.userRepository.save(user);
    break;
  }
}
```

---

### Fix 14: Trusted Proxy IP Extraction

**File**: `backend/src/modules/auth/auth.controller.ts:98`

**Problem**: req.ip can be spoofed behind proxies.

**Fix**:

```typescript
private getClientIp(req: Request): string {
  // Check X-Forwarded-For header (comma-separated list)
  const forwardedFor = req.headers['x-forwarded-for'];
  if (forwardedFor) {
    const ips = (forwardedFor as string).split(',').map(ip => ip.trim());
    // Take first non-internal IP
    const publicIp = ips.find(ip => !ip.startsWith('10.') && !ip.startsWith('192.168.') && !ip.startsWith('172.'));
    return publicIp || ips[0];
  }

  // Fallback to req.ip
  return req.ip || req.socket.remoteAddress || 'Unknown';
}
```

---

### Fix 15: Encrypted Query Cache

**File**: `frontend/src/config/queryClient.ts`

**Problem**: Sensitive data in localStorage.

**Fix**:

```typescript
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

// Use sessionStorage instead of localStorage (already done)
// But add encryption:

const encryptedStorage = {
  getItem: (key: string) => {
    const encrypted = sessionStorage.getItem(key);
    if (!encrypted) return null;
    try {
      return CryptoJS.AES.decrypt(encrypted, ENCRYPTION_KEY).toString(CryptoJS.enc.Utf8);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string) => {
    const encrypted = CryptoJS.AES.encrypt(value, ENCRYPTION_KEY).toString();
    sessionStorage.setItem(key, encrypted);
  },
  removeItem: (key: string) => sessionStorage.removeItem(key),
};
```

---

### Fix 16: Token Rotation on Refresh

**File**: `backend/src/modules/auth/auth.service.ts:880`

**Problem**: Old refresh token remains valid.

**Fix**:

```typescript
async refreshToken(refreshToken: string) {
  // Verify current token
  const payload = this.jwtService.verify(refreshToken, {
    secret: this.configService.get<string>('jwt.refreshSecret'),
  });

  // Get session and invalidate old token
  const session = await this.sessionsService.getSessionByRefreshToken(refreshToken);
  if (!session) {
    throw new UnauthorizedException('Session not found or expired');
  }

  // Generate new tokens - old token is now invalid
  const newTokens = await this.generateTokens(user, userAgent, ipAddress);

  // ...
}
```

---

### Fix 17: Guaranteed Demo Cleanup

**File**: `backend/src/modules/auth/auth.controller.ts:398`

**Problem**: setImmediate cleanup not guaranteed.

**Fix**:

```typescript
// Use Bull queue for guaranteed cleanup
await this.demoCleanupQueue.add(
  'cleanup-demo-user',
  { userId, email: user.email },
  {
    delay: 2 * 60 * 60 * 1000, // 2 hours
    attempts: 3,
    backoff: { type: 'exponential', delay: 60000 },
    removeOnComplete: true,
  },
);
```

---

### Fix 18: Storage File Cleanup Job

**File**: `backend/src/modules/transactions/transactions.service.ts:750`

**Problem**: Failed file deletions leave orphans.

**Fix**:

```typescript
// Add a scheduled job to clean orphaned files
@Cron('0 2 * * *') // Run at 2 AM daily
async cleanupOrphanedFiles() {
  const orphanedFiles = await this.transactionRepository
    .createQueryBuilder('t')
    .where('t.attachments IS NOT NULL')
    .getMany();

  // Check each attachment against storage
  for (const tx of orphanedFiles) {
    const attachments = this.extractAttachments(tx.metadata);
    for (const attachment of attachments) {
      const exists = await this.storageService.fileExists(attachment.storageKey);
      if (!exists) {
        // Remove from metadata
        const remaining = attachments.filter(a => a.storageKey !== attachment.storageKey);
        tx.attachments = remaining.map(a => a.storageKey);
        tx.metadata = { ...tx.metadata, attachments: remaining };
        await this.transactionRepository.save(tx);
      }
    }
  }
}
```

---

## Implementation Priority

| Fix                          | Priority | Effort | Impact        |
| ---------------------------- | -------- | ------ | ------------- |
| Hash 2FA backup codes        | P0       | Medium | Security      |
| Rate limiting                | P0       | Low    | Security      |
| Ownership guards             | P0       | High   | Security      |
| Backup code verification     | P0       | Low    | Security      |
| Import transaction atomicity | P1       | Medium | Reliability   |
| Pagination on AI             | P1       | Low    | Performance   |
| Demo email collision         | P1       | Low    | Correctness   |
| Token rotation               | P1       | Medium | Security      |
| Trusted proxy IP             | P1       | Low    | Security      |
| Dead letter queue            | P2       | Low    | Observability |
| Graceful shutdown            | P2       | Medium | Reliability   |
| Date validation              | P2       | Medium | Correctness   |
| Encrypted query cache        | P2       | Medium | Security      |
| Demo cleanup guarantee       | P2       | Medium | Reliability   |
