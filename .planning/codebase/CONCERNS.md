# Codebase Concerns

**Analysis Date:** 2026-03-08

## Tech Debt

### Type Safety Issues

**Widespread use of `as any` type assertions:**

- Files: `backend/src/modules/auth/auth.service.ts`, `backend/src/modules/transactions/transactions.service.ts`, `backend/src/modules/accounts/accounts.service.ts`, `backend/src/modules/gdpr/gdpr.service.ts`, `backend/src/modules/document-processing/document-processing.service.ts`
- Impact: Type errors bypassed, runtime failures possible, IDE autocomplete degraded
- Fix approach: Create proper DTO types, extend interfaces, remove unsafe casts

### Incomplete Implementations

**TODO comments found in critical areas:**

| Location                                                                              | Issue                                                                                                    |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `backend/src/modules/households/services/allowance.service.ts:327`                    | `CreateTransactionDto` type needs fixing                                                                 |
| `backend/src/modules/email/email.service.ts:43,55`                                    | Email sending not implemented, no SendGrid/SES integration                                               |
| `backend/src/modules/households/controllers/households.controller.ts:127,137,197,249` | Financial summary, service signature updates, allowance endpoints, privacy rules endpoints unimplemented |
| `frontend/src/features/accounts/hooks/useAccountFilters.ts:3`                         | Client-side filtering needs server-side for >100 accounts                                                |

### Monolithic Services

**Services exceeding 1000 lines (Single Responsibility Principle violation):**

| File                                                                     | Lines  | Issues                                                         |
| ------------------------------------------------------------------------ | ------ | -------------------------------------------------------------- |
| `backend/src/modules/auth/auth.service.ts`                               | ~1500  | "God Service" - handles auth, sessions, OAuth                  |
| `backend/src/modules/document-processing/document-processing.service.ts` | ~1600  | PDF parsing, password handling, metadata extraction all in one |
| `backend/src/modules/insights/insights.service.ts`                       | ~1000+ | Multiple analysis types tightly coupled                        |

**Fix approach:** Split into focused services (AuthService, SessionService, OAuthService for auth)

### Test Coverage

- **Status:** ~99% of backend services have no unit tests
- Only services with spec files: `transactions.service.spec.ts`, `groups.service.spec.ts`, `shared-expenses.service.spec.ts`, `document-processing.service.spec.ts`
- Fix approach: Add tests for critical business logic services (auth, budgets, settlements)

---

## Known Bugs

### Client-Side Filtering Limitation

- File: `frontend/src/features/accounts/hooks/useAccountFilters.ts:3`
- Symptom: Performance degrades with >100 accounts
- Fix: Move filtering to server-side with pagination

### Email Integration Incomplete

- Files: `backend/src/modules/email/email.service.ts`
- Symptom: Email processing pipeline has multiple failure points that return `null` silently
- Trigger: Email parsing/categorization can fail without clear error responses
- Fix: Implement proper error handling and return meaningful responses

### Document Processing Fragility

- File: `backend/src/modules/document-processing/document-processing.service.ts`
- Symptom: 1600+ line service handles too many responsibilities
- Trigger: Different PDF statement formats may fail parsing
- Fix: Decompose into smaller services (PDFParser, PasswordHandler, MetadataExtractor)

---

## Security Considerations

### Hardcoded Credentials

**Risk:** Demo user passwords and secrets in seed scripts

- Files: `backend/src/scripts/seed-comprehensive-demo.ts`, `backend/src/scripts/seed-demo-user.ts`
- Impact: Exposes default credentials if committed
- Current mitigation: Development-only, should use environment variables
- Recommendations: Remove hardcoded passwords, use `.env` with random generation

### OAuth Token Storage

**Risk:** OAuth tokens stored as plain text in database

- File: `backend/src/modules/auth/auth.service.ts`
- Impact: Tokens readable if database compromised
- Recommendations: Encrypt tokens at rest using `encryption.util.ts`

### Weak Encryption Key

**Risk:** Default encryption key used in development

- Files: `backend/src/common/utils/encryption.util.ts`
- Impact: Sensitive data (statement passwords) vulnerable
- Recommendations: Enforce strong key requirement, warn if weak key detected

### Statement Password Handling

**Risk:** PDF passwords stored encrypted but decryption key management unclear

- File: `backend/src/modules/accounts/accounts.service.ts:263-270`
- Impact: Passwords may be unrecoverable if encryption key changes
- Recommendations: Add key rotation support, clear error messages

---

## Performance Bottlenecks

### N+1 Query Issues

**Common pattern in TypeORM QueryBuilder usage:**

| File                                                       | Risk                 |
| ---------------------------------------------------------- | -------------------- |
| `backend/src/modules/transactions/transactions.service.ts` | Transaction listings |
| `backend/src/modules/budgets/budgets.service.ts`           | Budget calculations  |
| `backend/src/modules/analytics/analytics.service.ts`       | Dashboard queries    |

**Fix approach:** Use QueryBuilder's `.leftJoinAndSelect()` or DataLoader for batching

### Missing Database Indexes

**Frequently queried columns without indexes:**

- `userId` on transaction, account, budget tables
- `householdId` on household-related tables
- `accountId` on transaction tables

**Fix approach:** Add database migrations for index creation

### Local File Storage

**Risk:** Local filesystem storage unsuitable for horizontal scaling

- Files: `backend/src/common/utils/file.util.ts` (if exists)
- Impact: Cannot scale across multiple instances
- Recommendations: Migrate to S3/Blob storage (AWS SDK already in dependencies)

---

## Fragile Areas

### Email Processing Pipeline

**Files:** `backend/src/modules/email/email.service.ts`, `backend/src/modules/email/services/email-classification.service.ts`

- Why fragile: Multiple stages return `null` on failure without clear error paths (9+ null returns in classification)
- Safe modification: Add explicit error types, log failures with context
- Test coverage: None found

### Settlement Algorithm

**Files:** `backend/src/modules/groups/groups.service.ts`

- Why fragile: Complex financial calculations with no unit tests
- Safe modification: Add comprehensive test cases, verify with known scenarios
- Test coverage: Partial in `groups.service.spec.ts` - settlement not tested

### AI Categorization Pipeline

**Files:** `backend/src/modules/import/statement-parsing/*`

- Why fragile: Returns empty arrays or null on parsing failures
- Safe modification: Add fallback categorization, error recovery

---

## Scaling Limits

### Memory - Document Processing

- Current capacity: Processes PDFs sequentially
- Limit: Large PDFs can exhaust memory
- Scaling path: Implement streaming, process in queue workers

### Database Connections

- Current capacity: Default TypeORM pool size
- Limit: Connection exhaustion under high load
- Scaling path: Configure connection pooling, add read replicas

### Redis Cache

- Current capacity: Single Redis instance
- Limit: Memory limits on cache size
- Scaling path: Implement cache warming, consider Redis Cluster

---

## Dependencies at Risk

### NestJS Version Compatibility

- Package: `@nestjs/*` (multiple versions at ^10.3.3)
- Risk: Breaking changes in minor updates
- Impact: May break custom decorators or guards
- Migration plan: Test thoroughly before upgrading

### PDF Processing Libraries

- Package: `pdf-parse`, `pdfjs-dist`, `pdf-lib`
- Risk: Version mismatches between packages
- Impact: PDF parsing failures
- Migration plan: Consolidate to single library (pdf-lib preferred)

### AI SDKs

- Package: `openai` (^4.28.0)
- Risk: API breaking changes
- Impact: Chat/completion features break
- Migration plan: Pin version, create abstraction layer

---

## Test Coverage Gaps

### Untested Critical Services

| Service             | Files                                                          | Risk                           |
| ------------------- | -------------------------------------------------------------- | ------------------------------ |
| Auth Service        | `backend/src/modules/auth/auth.service.ts`                     | Security-critical, breaks auth |
| Budget Service      | `backend/src/modules/budgets/budgets.service.ts`               | Financial miscalculation       |
| Household Allowance | `backend/src/modules/households/services/allowance.service.ts` | Financial distribution errors  |
| GDPR Export         | `backend/src/modules/gdpr/gdpr.service.ts`                     | Data compliance                |
| Email Processing    | `backend/src/modules/email/*.ts`                               | Data loss                      |

**Priority:** High - Auth, Budgets, GDPR should be prioritized

### Frontend Testing

- Test framework: Vitest configured but minimal test files
- Risk: UI regressions undetected
- Priority: Medium

---

## Error Handling Inconsistencies

### Pattern Variations

**Found 239 catch blocks** with inconsistent patterns:

- Some log errors: `this.logger.error()`
- Some use `console.error()`: `frontend/src/hooks/useWebSocket.ts`, `frontend/src/services/api.ts`
- Some silently catch: Many async operations

**Fix approach:** Enforce standardized error handling via ESLint rules, create decorator/helper

### Console vs Logger

- 255 `console.log/error/warn` calls found
- Backend should use Winston logger only
- Frontend should use error reporting service

---

## Additional Concerns

### Feature Flags Complexity

- File: `packages/flagforge-backend/src/flagforge.service.ts`
- Issue: Complex feature access logic with 9+ null returns
- Risk: Unexpected feature visibility

### WebSocket Connection Management

- File: `frontend/src/hooks/useWebSocket.ts`
- Issue: No reconnection strategy, manual refresh needed
- Risk: Users miss real-time updates

### Subscription Usage Tracking

- Files: `backend/src/common/services/feature-access.service.ts`
- Issue: Race conditions possible in concurrent updates
- Fix: Use atomic database operations

---

_Concerns audit: 2026-03-08_
