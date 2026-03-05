# Codebase Concerns

**Analysis Date:** 2026-03-05

## Tech Debt

### Incomplete Email Implementation
- Issue: Email service has TODO comments indicating implementation is incomplete
- Files: `backend/src/modules/email/email.service.ts`
- Impact: Email notifications not functional in production
- Fix approach: Integrate with SendGrid, AWS SES, or similar email provider

### Type Safety Gaps
- Issue: Extensive use of `as any` type assertions throughout codebase
- Files: 
  - `backend/src/modules/auth/auth.service.ts` (lines 219, 288, 350, 586, 637, 692, 711, 746, 760)
  - `backend/src/modules/transactions/transactions.service.ts` (lines 65-85)
  - `backend/src/modules/subscriptions/subscriptions.service.ts` (lines 223-257, 398-446)
  - `backend/src/modules/households/services/allowance.service.ts` (line 327)
  - `backend/src/modules/gdpr/gdpr.service.ts` (lines 242-311)
- Impact: Runtime errors possible, IDE autocompletion degraded
- Fix approach: Create proper TypeScript interfaces for all DTOs and entity types

### Hardcoded Credentials in Seed Scripts
- Issue: Demo passwords and credentials embedded in seed scripts
- Files: `backend/src/scripts/seed-comprehensive-demo.ts` (line 756: password: demo123)
- Impact: Security risk if these files are committed with real credentials
- Fix approach: Use environment variables for all credentials in seed scripts

### Incomplete Controller Implementations
- Issue: Households controller has multiple TODO comments for unimplemented endpoints
- Files: `backend/src/modules/households/controllers/households.controller.ts` (lines 127, 137, 197, 249)
- Impact: Missing functionality for financial summary, allowance, and privacy rules endpoints
- Fix approach: Implement the missing service methods and wire up endpoints

### Account Filter Performance
- Issue: Client-side filtering for accounts with TODO noting need for server-side filtering
- Files: `frontend/src/features/accounts/hooks/useAccountFilters.ts` (line 3)
- Impact: Performance issues when user has >100 accounts
- Fix approach: Implement server-side filtering and pagination

## Known Bugs

**No explicit bug reports found.** However, the incomplete implementations and TODOs suggest potential runtime issues.

## Security Considerations

### Weak Encryption Key in Development
- Risk: Default encryption key used when ENCRYPTION_KEY not set
- Files: `backend/src/common/utils/encryption.util.ts` (lines 9-23)
- Current mitigation: Console warning in dev, throws error in production
- Recommendations: Make ENCRYPTION_KEY required in all environments

### OAuth Token Handling
- Risk: Tokens stored without encryption in database
- Files: `backend/src/modules/oauth/oauth.service.ts`
- Current mitigation: Access/refresh tokens stored as plain text
- Recommendations: Encrypt sensitive OAuth tokens at rest

### Password Handling
- Risk: Demo user password exposed in seed script
- Files: `backend/src/scripts/seed-comprehensive-demo.ts`
- Current mitigation: None
- Recommendations: Remove hardcoded passwords, use environment variables

## Performance Bottlenecks

### Large Monolithic Services
- Problem: Services exceed 1000 lines, indicating potential for decomposition
- Files:
  - `backend/src/modules/auth/auth.service.ts` (1521 lines)
  - `backend/src/modules/insights/insights.service.ts` (1188 lines)
  - `backend/src/modules/document-processing/document-processing.service.ts` (1097 lines)
  - `backend/src/modules/export/export.service.ts` (993 lines)
  - `backend/src/modules/email/email.service.ts` (993 lines)
- Cause: Multiple responsibilities in single files
- Improvement path: Split services by domain (auth: login, registration, sessions; email: parsing, classification, sending)

### N+1 Query Risk
- Problem: Multiple QueryBuilder calls without explicit eager loading or joins
- Files:
  - `backend/src/modules/budgets/budgets.service.ts`
  - `backend/src/modules/analytics/analytics.service.ts`
  - `backend/src/modules/dashboard/dashboard.service.ts`
- Cause: Missing `.leftJoinAndSelect()` or `.getMany()` after loading relations
- Improvement path: Review all QueryBuilder usage and add proper eager loading

### Console Logging in Production
- Problem: 188 instances of console.log/error/warn in backend code
- Files: Multiple service files including `allowance.service.ts`, `chat.service.ts`, seed scripts
- Cause: Debugging code left in production
- Improvement path: Replace all console.* calls with Winston logger

## Fragile Areas

### Complex Auth Service
- Files: `backend/src/modules/auth/auth.service.ts`
- Why fragile: 1521 lines handling registration, login, OAuth, sessions, 2FA, password reset
- Safe modification: Break into smaller services (AuthService, SessionService, OAuthService)
- Test coverage: Requires comprehensive unit tests

### Email Processing Pipeline
- Files: `backend/src/modules/email/email.service.ts`, `email-parser.service.ts`, `email-categorization.service.ts`
- Why fragile: Multiple stages of parsing and classification with null returns on failure
- Safe modification: Add error boundaries and logging at each stage
- Test coverage: No tests found for email processing

### Document Processing
- Files: `backend/src/modules/document-processing/document-processing.service.ts` (1097 lines)
- Why fragile: Handles PDF parsing, password-protected files, bank statement extraction
- Safe modification: Extract parser logic into separate classes
- Test coverage: Unknown

### Frontend Component Complexity
- Files: `frontend/src/components/ai-chatbot/AIChatbot.tsx`, `frontend/src/pages/SuperAdminPage.tsx`
- Why fragile: Large component files with multiple responsibilities
- Safe modification: Break into smaller components with hooks for logic

## Scaling Limits

### Database
- Current capacity: No explicit limits measured
- Limit: Missing database indexes on frequently queried columns
- Scaling path: Add indexes for userId, householdId, transactionDate on transaction tables

### Cache
- Current capacity: Redis-based caching implemented
- Limit: Cache invalidation may be inconsistent
- Scaling path: Review cache hit rates and implement cache warming

### File Storage
- Current capacity: Local filesystem for document storage
- Limit: Not designed for horizontal scaling
- Scaling path: Migrate to S3-compatible object storage

## Dependencies at Risk

### Old Package Versions
- Risk: Some dependencies may have security vulnerabilities
- Impact: Potential supply chain attacks
- Migration plan: Run npm audit and upgrade vulnerable packages

### Google APIs
- Risk: googleapis version 166.0.0 may have breaking changes
- Impact: OAuth and Gmail integration may fail
- Migration plan: Review changelog and test thoroughly

## Missing Critical Features

### Comprehensive Test Suite
- Problem: Only 1 spec file found in entire backend
- Files: `backend/src/modules/transactions/transactions.service.spec.ts`
- Blocks: Safe refactoring, confidence in bug fixes

### Error Handling Consistency
- Problem: Inconsistent error handling across services
- Blocks: User-friendly error messages, proper HTTP status codes

### API Documentation
- Problem: Swagger decorators present but may be incomplete
- Blocks: Third-party integrations, API discoverability

## Test Coverage Gaps

### Backend Test Coverage
- What's not tested: 99% of services have no unit tests
- Files: All services except `transactions.service.ts`
- Risk: Breaking changes go undetected
- Priority: High

### Frontend Test Coverage
- What's not tested: No test files found for components or hooks
- Files: `frontend/src/` - no coverage
- Risk: UI regressions undetected
- Priority: High

### Integration Tests
- What's not tested: No e2e tests configured or found
- Risk: API contract breaking
- Priority: Medium

---

*Concerns audit: 2026-03-05*
