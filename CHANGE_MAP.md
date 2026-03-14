# CHANGE MAP - Phase 1

This document maps each fix to the files that need modification.

---

## Fix 1: Hash 2FA Backup Codes

**Issue**: Backup codes stored as plaintext in database

**Files**:

- `backend/src/modules/auth/auth.service.ts` - Add backup code verification method during login

**Dependency**: None

**Blast Radius**: Low - only affects 2FA login flow

---

## Fix 2: Add Rate Limiting to Auth Endpoints

**Issue**: No protection against brute force attacks

**Files**:

- `backend/src/modules/auth/auth.module.ts` - Add ThrottlerModule
- `backend/src/modules/auth/auth.controller.ts` - Apply throttle decorators

**Dependency**: Requires `@nestjs/throttler` package

**Blast Radius**: Medium - affects all auth endpoints

---

## Fix 3: Add Ownership Guards

**Issue**: Manual userId checks everywhere, risk of IDOR

**Files**:

- `backend/src/common/guards/ownership.guard.ts` - Create new guard (or enhance existing)
- All resource controllers - Add guard decorators

**Dependency**: None - new files

**Blast Radius**: High - affects all controllers (but safer)

---

## Fix 4: Transaction Atomicity in Import

**Issue**: Partial imports leave inconsistent state

**Files**:

- `backend/src/modules/import/import.service.ts` - Wrap in transaction

**Dependency**: None

**Blast Radius**: Medium - affects import flow only

---

## Fix 5: Add Pessimistic Lock to Transaction Delete

**Issue**: Race condition in delete

**Files**:

- `backend/src/modules/transactions/transactions.service.ts` - Add lock option

**Dependency**: None

**Blast Radius**: Low - affects delete flow only

---

## Fix 6: Pagination on AI Insights

**Issue**: Unbounded query for large datasets

**Files**:

- `backend/src/modules/ai/ai.service.ts` - Add take/skip limits

**Dependency**: None

**Blast Radius**: Low - affects AI insights only

---

## Fix 7: Demo Email Collision Handling

**Issue**: Possible email collision with random suffix

**Files**:

- `backend/src/modules/auth/auth.service.ts` - Add retry logic with UUID

**Dependency**: None

**Blast Radius**: Low - affects demo login only

---

## Fix 8: Dead Letter Queue Configuration

**Issue**: Failed jobs removed without investigation

**Files**:

- `backend/src/modules/transactions/transactions.service.ts` - Add removeOnFail: false
- Other queue producers

**Dependency**: None

**Blast Radius**: Low - affects job failure handling

---

## Fix 9: Graceful Shutdown

**Issue**: In-flight requests terminated on shutdown

**Files**:

- `backend/src/app.module.ts` - Add lifecycle hooks

**Dependency**: None

**Blast Radius**: Medium - affects entire app

---

## Fix 10: Date Validation in Import

**Issue**: Invalid dates silently converted to today

**Files**:

- `backend/src/modules/import/import.service.ts` - Throw on invalid dates

**Dependency**: None

**Blast Radius**: Low - affects import only

---

## Fix 11: Constants Extraction

**Issue**: Magic numbers throughout

**Files**:

- `backend/src/shared/constants/auth.constants.ts` - Create new file
- `backend/src/modules/auth/auth.service.ts` - Use constants

**Dependency**: None - new file

**Blast Radius**: Low - refactoring only

---

## Fix 12: Type Safety Improvements

**Issue**: Using `any` throughout

**Files**:

- `backend/src/modules/import/import.service.ts` - Add interfaces
- `backend/src/modules/email/email.service.ts` - Add interfaces

**Dependency**: None

**Blast Radius**: Low - refactoring only

---

## Summary of File Changes

| File                    | Fixes Applied |
| ----------------------- | ------------- |
| auth.service.ts         | 1, 7, 11      |
| auth.module.ts          | 2             |
| auth.controller.ts      | 2             |
| transactions.service.ts | 5, 8          |
| import.service.ts       | 4, 10, 12     |
| ai.service.ts           | 6             |
| accounts.service.ts     | -             |
| ownership.guard.ts      | 3 (new)       |
| app.module.ts           | 9             |
| auth.constants.ts       | 11 (new)      |

---

## Consumer Analysis

### auth.service.ts Consumers:

- auth.controller.ts
- Any service importing AuthService

### import.service.ts Consumers:

- import.controller.ts

### transactions.service.ts Consumers:

- transactions.controller.ts
- transaction-related controllers

### ai.service.ts Consumers:

- ai.controller.ts

---

## Risk Assessment

| Fix                | Risk Level | Mitigation                                    |
| ------------------ | ---------- | --------------------------------------------- |
| 2FA Backup Codes   | High       | Already hashed, just need verification method |
| Rate Limiting      | Medium     | Can be tuned via config                       |
| Ownership Guards   | High       | Test thoroughly, gradual rollout              |
| Import Transaction | High       | Test rollback scenarios                       |
| Pagination         | Low        | Add warning if truncated                      |
| Demo Email         | Low        | Simple retry logic                            |
| DLQ Config         | Low        | Monitor failed jobs                           |
| Graceful Shutdown  | High       | Test in staging first                         |
