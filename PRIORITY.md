# Priority Matrix

This document categorizes all identified issues by severity with justification.

---

## P0 — Critical (Security/Data Corruption/Production Outage)

| #   | Issue                             | Location                    | Technical Reasoning                                                                                                                                       |
| --- | --------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **2FA Backup Codes Plaintext**    | `user.entity.ts:112-113`    | Backup codes stored as simple-array without hashing. Database compromise = full account takeover. No way to detect misuse since they're single-use.       |
| 2   | **No Rate Limiting on Auth**      | `auth.controller.ts`        | Login, register, password reset have no throttling. Vulnerable to credential stuffing, enumeration attacks. 5 failed attempts/minute per IP should block. |
| 3   | **No Ownership Guards**           | All controllers             | Every service manually checks `userId` on every operation. Easy to miss checks, no centralized enforcement. Risk of IDOR vulnerabilities.                 |
| 4   | **Import Not Atomic**             | `import.service.ts:121-140` | Partial import failure leaves database in inconsistent state. Account balances don't match transactions. Data corruption risk.                            |
| 5   | **Large Query Memory Exhaustion** | `ai.service.ts:460-472`     | No `take()` limit on transaction query. 100k+ records loads into memory, causes OOM or timeout.                                                           |
| 6   | **Backup Code Verification Bug**  | `auth.service.ts:1414`      | findIndex with async callback returns Promise (always truthy), so findIndex returns -1. Backup codes never work.                                          |

---

## P1 — Major (Performance/Reliability Risks)

| #   | Issue                            | Location                      | Technical Reasoning                                                                                             |
| --- | -------------------------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 7   | **Race Condition in Delete**     | `transactions.service.ts:583` | Missing pessimistic lock on delete. Concurrent deletes can double-reverse balance.                              |
| 8   | **Demo User Creation Unbounded** | `auth.service.ts:267`         | No CAPTCHA, no rate limit on demo login. Could create thousands of demo accounts for resource exhaustion.       |
| 9   | **N+1 in Email Sync**            | `email.service.ts:595`        | Each transaction does 3+ queries sequentially. 100 transactions = 300+ DB calls. Performance bottleneck.        |
| 10  | **No Graceful Shutdown**         | All services                  | In-flight requests terminated on deployment. Users lose data mid-operation.                                     |
| 11  | **Failed Jobs Lost**             | `transactions.service.ts:560` | `removeOnFail: true` by default. Failed audit logs disappear after 3 retries, no recovery.                      |
| 12  | **Encryption Key Rotation**      | `accounts.service.ts:280`     | No key rotation mechanism. If encryption key changes, all statement passwords become unrecoverable permanently. |
| 13  | **No Token Rotation**            | `auth.service.ts:880`         | Refresh tokens not invalidated on use. Stolen tokens valid for 30 days.                                         |
| 14  | **Untrusted IP Extraction**      | `auth.controller.ts:98`       | req.ip used without X-Forwarded-For parsing. Behind proxies, returns internal IPs.                              |
| 15  | **Query Cache XSS Exposure**     | `queryClient.ts:129`          | localStorage cache with sensitive financial data. XSS can read all data.                                        |

---

## P2 — Moderate (Maintainability/Design Issues)

| #   | Issue                             | Location                      | Technical Reasoning                                                        |
| --- | --------------------------------- | ----------------------------- | -------------------------------------------------------------------------- |
| 16  | **Massive AuthService**           | `auth.service.ts:1600+`       | Single file 1600+ lines. Hard to test, onboard, maintain. Should be split. |
| 17  | **Magic Numbers**                 | Throughout                    | `3600000`, `2 * 60 * 60 * 1000` scattered. Should use named constants.     |
| 18  | **Inconsistent Error Handling**   | Multiple files                | Some throw specific exceptions, others generic. Makes debugging harder.    |
| 19  | **Type Safety Gaps**              | Multiple files                | `any` types throughout. Runtime errors, poor IDE support.                  |
| 20  | **No API Versioning**             | All endpoints                 | All `/api/*` with no version. Breaking changes require coordination.       |
| 21  | **Invalid Dates Silent Fallback** | `import.service.ts:571`       | Invalid dates convert to today silently. Data corruption, wrong analytics. |
| 22  | **Demo Email Collision**          | `auth.service.ts:272`         | `Math.random()` collision possible under load. Should use UUID.            |
| 23  | **Demo Cleanup Not Guaranteed**   | `auth.controller.ts:398`      | setImmediate cleanup may never execute. Demo accounts accumulate.          |
| 24  | **Orphaned Storage Files**        | `transactions.service.ts:750` | File deletion failures leave orphans. No cleanup job.                      |

---

## P3 — Minor (Style/Readability)

| #   | Issue                          | Location            | Technical Reasoning                                                            |
| --- | ------------------------------ | ------------------- | ------------------------------------------------------------------------------ |
| 25  | **Inconsistent Logging**       | Throughout          | Mix of `logger.log` and `Logger.warn` (wrong usage). Should be consistent.     |
| 26  | **Missing JSDoc**              | Many services       | Complex business logic undocumented. Hard for new developers.                  |
| 27  | **No Request Correlation IDs** | All controllers     | Can't trace requests across services. Makes debugging distributed issues hard. |
| 28  | **No Health Check Depth**      | `health.service.ts` | Doesn't check DB, Redis, external services. Health endpoint lies.              |

---

## Summary by Category

### Security (P0-P1)

- 2FA backup codes plaintext
- Backup code verification bug
- No rate limiting
- No ownership guards
- Demo user unbounded
- No token rotation
- Query cache XSS exposure

### Data Integrity (P0-P1)

- Import not atomic
- Race condition delete
- Invalid dates silent fallback
- Encryption key rotation

### Performance (P1)

- N+1 queries email sync
- Large query no pagination

### Reliability (P1-P2)

- No graceful shutdown
- Failed jobs lost
- Demo email collision
- Demo cleanup not guaranteed
- Orphaned storage files

### Maintainability (P2-P3)

- Massive AuthService
- Magic numbers
- Type safety gaps
- Inconsistent errors

### Observability (P3)

- No correlation IDs
- Shallow health checks

---

## Recommended Immediate Actions

### Before Next Release (P0)

1. Hash 2FA backup codes
2. Fix backup code verification bug
3. Add rate limiting
4. Add transaction atomicity to import
5. Add pagination to AI endpoints

### Within 2 Sprints (P1)

1. Implement ownership guards
2. Fix race condition in delete
3. Add demo rate limiting
4. Fix N+1 in email sync
5. Configure dead letter queue
6. Add token rotation
7. Fix IP extraction behind proxies
8. Encrypt query cache

### Within Quarter (P2)

1. Split AuthService
2. Extract constants
3. Add graceful shutdown
4. Implement API versioning
5. Add demo cleanup guarantees
6. Add storage cleanup job
