# PARALLEL PLAN - Phase 2

This document groups fixes into independent parallel work units.

---

## Work Unit 1: Constants and Types Foundation (No Dependencies)

**Purpose**: Create shared constants and types that other fixes will use

**Files**:

- `backend/src/shared/constants/auth.constants.ts` - NEW FILE
- `backend/src/modules/import/import.service.ts` - Add type interfaces

**Changes**:

- Create auth constants file with named values for all magic numbers
- Add `ParsedTransaction` interface to import service

**Execution**: First - no dependencies

---

## Work Unit 2: Security Enhancements (Parallel)

**Purpose**: Implement security fixes that don't affect business logic

**Items**:

### 2a. Rate Limiting

- Files: `auth.module.ts`, `auth.controller.ts`
- Add `@nestjs/throttler` module
- Apply `@Throttle()` decorators to auth endpoints

### 2b. 2FA Backup Code Verification

- Files: `auth.service.ts`
- Add method to verify backup codes during login
- Handle backup code usage (mark as used)

**Execution**: Parallel - these don't depend on each other

---

## Work Unit 3: Data Integrity (Parallel)

**Purpose**: Fix transaction and import atomicity

**Items**:

### 3a. Transaction Atomicity in Import

- Files: `import.service.ts`
- Wrap import logic in `dataSource.transaction()`

### 3b. Pessimistic Lock on Delete

- Files: `transactions.service.ts`
- Add `lock: { mode: 'pessimistic_write' }` to remove method

**Execution**: Parallel - different methods

---

## Work Unit 4: Reliability Improvements (Parallel)

**Purpose**: Add resilience to the system

**Items**:

### 4a. Demo Email Collision Fix

- Files: `auth.service.ts`
- Replace Math.random() with UUID
- Add collision retry logic

### 4b. Dead Letter Queue

- Files: `transactions.service.ts`
- Change `removeOnFail: false` for audit jobs

### 4c. AI Pagination

- Files: `ai.service.ts`
- Add `take: 1000` limit to queries

### 4d. Date Validation

- Files: `import.service.ts`
- Throw BadRequestException on invalid dates instead of silent fallback

**Execution**: Parallel - independent changes

---

## Work Unit 5: Graceful Shutdown (Depends on Unit 4)

**Purpose**: Add lifecycle management

**Files**: `app.module.ts`

**Changes**:

- Add `onModuleDestroy` hook
- Close queue connections
- Close database connections

**Execution**: After Unit 4 - can be done anytime

---

## Work Unit 6: Ownership Guards (Advanced - Optional)

**Purpose**: Add declarative authorization

**Files**: `common/guards/ownership.guard.ts` (NEW)

**Note**: This is a larger architectural change - may need separate PR

**Execution**: Last - significant change, requires testing

---

## Execution Order

```
Phase 1: Work Unit 1 (Foundation)
    |
    v
Phase 2: Work Units 2, 3, 4 (Parallel)
    |
    v
Phase 3: Work Unit 5 (Graceful Shutdown)
    |
    v
Phase 4: Work Unit 6 (Optional - Architectural)
```

---

## Verification Steps After Each Unit

| Unit | Verification                              |
| ---- | ----------------------------------------- |
| 1    | TypeScript compiles, constants accessible |
| 2    | Rate limiting works, 2FA flow complete    |
| 3    | Import atomic, delete locked              |
| 4    | Demo works, DLQ configured, AI paginated  |
| 5    | Graceful shutdown hooks present           |
| 6    | Ownership guards work on test endpoint    |

---

## Testing Strategy

### Unit Tests

- Test rate limiting configuration
- Test backup code verification
- Test import transaction rollback
- Test date parsing validation

### Integration Tests

- End-to-end import flow
- Concurrent transaction operations
- Graceful shutdown in container

### Manual Testing

- Rate limit thresholds
- Demo account creation
- AI insights with large dataset

---

## Rollback Plan

| Fix               | Rollback Method            |
| ----------------- | -------------------------- |
| Rate Limiting     | Remove Throttle decorator  |
| Import Atomicity  | Remove transaction wrapper |
| Pessimistic Lock  | Remove lock option         |
| Demo Email        | Use simpler ID generation  |
| DLQ               | Set removeOnFail: true     |
| Pagination        | Remove take() limit        |
| Date Validation   | Restore silent fallback    |
| Graceful Shutdown | Remove lifecycle hook      |
