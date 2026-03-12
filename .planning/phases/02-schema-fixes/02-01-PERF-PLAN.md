# Plan: Phase 2 - Performance Optimization (Part 1)

**Phase:** 2
**Plan:** 01
**Requirements:** PERF-01, PERF-02

## Goal

Add composite indexes for common query patterns and foreign key columns.

## Tasks

### Task 1: Add Composite Indexes (PERF-01)

- [ ] 1.1 Create migration to add composite indexes:
  - `idx_transactions_user_date` on (userId, date)
  - `idx_transactions_account_date` on (accountId, date)
  - `idx_transactions_user_type_date` on (userId, type, date)
- [ ] 1.2 Add index on transactions.categoryId
- [ ] 1.3 Add index on accounts.userId
- [ ] 1.4 Add index on categories.userId

### Task 2: Add Foreign Key Indexes (PERF-02)

- [ ] 2.1 Create migration to add indexes on frequently queried FK columns:
  - budgets.userId
  - budgets.categoryId
  - groups.createdBy
  - group_members.userId
  - group_members.groupId
  - investments.userId
- [ ] 2.2 Run migration

## Verification

- [ ] Indexes visible in database: `SELECT * FROM pg_indexes WHERE ...`
- [ ] Query plans use indexes (EXPLAIN ANALYZE)

## Dependencies

None - runs after Phase 1

## Estimated Duration

15 minutes

---

_Plan created: 2026-03-11_
