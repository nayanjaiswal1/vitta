# Issue Priority Classification

## P0 — Critical (Security/Data Corruption/Production Outage)

### Issue 1: O(n²) Duplicate Detection Algorithm

- **File**: `backend/src/modules/ai/ai.service.ts:232-341`
- **Problem**: Loads ALL user transactions into memory then does O(n²) comparison. Users with 100K+ transactions will cause memory exhaustion or timeout.
- **Impact**: Production outage for power users
- **Complexity**: High (requires SQL refactoring)

### Issue 2: Per-User Rate Limiting Missing

- **File**: `backend/src/app.module.ts:86-92`
- **Problem**: Global rate limit (100 req/min) shared by all users. One user can DOS everyone.
- **Impact**: Production outage / Security vulnerability
- **Complexity**: Medium (NestJS throttler configuration)

### Issue 3: No Idempotency on Transaction Creation

- **File**: `backend/src/modules/transactions/transactions.service.ts:99-111`
- **Problem**: Request timeout after create causes duplicate transactions on retry.
- **Impact**: Data corruption (duplicate transactions)
- **Complexity**: Medium (requires idempotency key pattern)

---

## P1 — Major (Performance/Reliability Risks)

### Issue 4: N+1 Query in Transaction Serialization

- **File**: `backend/src/modules/transactions/transactions.service.ts:1238-1287`
- **Problem**: Each transaction triggers separate audit log query. With 50 transactions = 50 queries.
- **Impact**: Performance degradation, slow page loads
- **Complexity**: Low (use existing batch method)

### Issue 5: No Retry on OpenAI API Calls

- **File**: `backend/src/modules/ai/ai.service.ts`
- **Problem**: Single OpenAI call failure crashes entire operation. No resilience to transient failures.
- **Impact**: Poor reliability, user frustration
- **Complexity**: Low (add max_retries)

### Issue 6: Demo Users Never Cleaned Up

- **File**: `backend/src/modules/auth/auth.service.ts:242-284`
- **Problem**: Demo users accumulate indefinitely. Comment mentions 2-hour cleanup but no implementation.
- **Impact**: Database bloat, resource waste
- **Complexity**: Low (add Cron job)

### Issue 7: Invalid Transaction Type Not Validated

- **File**: `backend/src/modules/transactions/transactions.service.ts:140-142`
- **Problem**: Uses `as TransactionType` cast bypassing type safety. Negative amounts on expenses cause incorrect balance changes.
- **Impact**: Incorrect financial data
- **Complexity**: Low (add enum validation)

---

## P2 — Moderate (Maintainability/Design Issues)

### Issue 8: Magic Numbers Throughout Codebase

- **Locations**: Multiple files
- **Problem**: Hardcoded values (50, 1000, 25, 2, etc.) scattered without explanation.
- **Impact**: Maintenance difficulty, configuration errors
- **Complexity**: Low (extract to constants)

### Issue 9: Bulk Delete Race Condition

- **File**: `backend/src/modules/transactions/transactions.service.ts:577-585`
- **Problem**: Parallel deletes without coordination can cause partial failures.
- **Impact**: Confusing error messages, partial deletes
- **Complexity**: Low (sequential processing)

### Issue 10: User Input in AI Prompts Not Sanitized

- **File**: `backend/src/modules/ai/ai.service.ts:74-84`
- **Problem**: User-provided description directly interpolated into prompts.
- **Impact**: Potential prompt injection risk
- **Complexity**: Low (add sanitization function)

### Issue 11: Error Messages Leak Internal Details

- **File**: `backend/src/modules/ai/ai.service.ts:104-106`
- **Problem**: Error messages expose stack traces and internal state.
- **Impact**: Information disclosure
- **Complexity**: Low (separate logging from user message)

### Issue 12: Cache Failures Silent

- **File**: `backend/src/common/services/cache.service.ts:18-28`
- **Problem**: Cache errors return null, hiding infrastructure issues.
- **Impact**: Poor observability, harder debugging
- **Complexity**: Low (add metrics/flags)

---

## P3 — Minor (Style/Readability)

### Issue 13: Type Coercion with `any`

- **File**: `backend/src/modules/transactions/transactions.service.ts:47`
- **Problem**: `type: any` defeats TypeScript safety.
- **Impact**: Runtime errors, poor IDE support
- **Complexity**: Low (use proper type)

### Issue 14: Frontend No Error Toast on Optimistic Failure

- **File**: `frontend/src/hooks/useCrud.ts:82-88`
- **Problem**: Failed optimistic updates only log to console.
- **Impact**: Poor UX
- **Complexity**: Low (add toast.error)

### Issue 15: Service Worker in Development

- **File**: `frontend/src/main.tsx:27`
- **Problem**: Service worker registers even in dev mode.
- **Impact**: Confusion, potential caching issues
- **Complexity**: Trivial (add env check)

---

## Prioritized Action Matrix

| Priority | Count | Estimated Effort | Business Impact |
| -------- | ----- | ---------------- | --------------- |
| P0       | 3     | 3-5 days         | Critical        |
| P1       | 4     | 2-3 days         | High            |
| P2       | 5     | 2 days           | Medium          |
| P3       | 3     | 0.5 days         | Low             |

### Recommended Sprint Planning

**Sprint 1 (P0 fixes)**:

- Day 1-2: Fix rate limiting (Issue #2)
- Day 3-4: Add idempotency keys (Issue #3)
- Day 5: Fix duplicate detection (Issue #1) - may need design discussion

**Sprint 2 (P1 fixes)**:

- Day 1: Fix N+1 queries (Issue #4)
- Day 2: Add OpenAI retry (Issue #5)
- Day 3: Implement demo cleanup job (Issue #6)
- Day 4: Add type validation (Issue #7)

**Sprint 3 (P2 fixes)**:

- Day 1-2: Extract constants (Issue #8)
- Day 3: Fix bulk delete (Issue #9)
- Day 4: Sanitize AI input (Issue #10)
- Day 5: Improve error handling (Issues #11, #12)

**Sprint 4 (P3 + Technical Debt)**:

- Fix type issues
- Improve frontend UX
- Add comprehensive tests
- Documentation

---

## Risk Assessment

Without P0 fixes:

- **Rate limiting**: High risk of production outage from traffic spike or attack
- **Idempotency**: Risk of data corruption from network issues
- **Duplicate detection**: Risk of complete failure for power users

These should be addressed immediately in production.
