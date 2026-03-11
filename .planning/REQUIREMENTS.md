# Requirements: Schema Fixes & Optimization

**Defined:** 2026-03-11
**Core Value:** Help users take control of their finances through intelligent automation and real-time insights

## v1 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Schema Corrections

- [x] **SCHM-01**: Add missing `phone` and `phoneVerified` columns to users table
- [x] **SCHM-02**: Add missing `reviewRequired`, `reviewNotes`, `status`, `scope`, `direction` columns to transactions table
- [x] **SCHM-03**: Add missing `paymentMode` column to transactions table
- [ ] **SCHM-04**: Add missing columns to accounts table (isPrimary, description, institutionName, bankName)
- [ ] **SCHM-05**: Add missing columns to categories table (parentId, description)
- [ ] **SCHM-06**: Add missing `status` enum values to subscriptions

### Performance Optimization

- [ ] **PERF-01**: Add composite indexes for common query patterns (userId + date, accountId + date)
- [ ] **PERF-02**: Add indexes on foreign key columns that are frequently queried
- [ ] **PERF-03**: Add partial indexes for soft-deleted records
- [ ] **PERF-04**: Analyze and optimize N+1 query patterns in services

### Data Integrity

- [ ] **INTY-01**: Add foreign key constraints for critical relationships
- [ ] **INTY-02**: Add unique constraints where needed (email, phone)
- [ ] **INTY-03**: Add check constraints for enum values
- [ ] **INTY-04**: Add triggers or application-level logic for computed columns

### Type Safety

- [ ] **TYPE-01**: Replace `any` types with specific types in TypeScript entities
- [ ] **TYPE-02**: Align TypeScript enums with PostgreSQL enums
- [ ] **TYPE-03**: Add proper cascade delete behaviors in relationships
- [ ] **TYPE-04**: Add database-level default values that match entity defaults

## Out of Scope

| Feature                      | Reason                          |
| ---------------------------- | ------------------------------- |
| Full schema redesign         | Incremental fixes, not rewrite  |
| Migration from scratch       | Existing data must be preserved |
| Database tuning (PostgreSQL) | App-level optimizations first   |

## Traceability

| Requirement | Phase   | Status      |
| ----------- | ------- | ----------- |
| SCHM-01     | Phase 1 | Completed   |
| SCHM-02     | Phase 1 | Completed   |
| SCHM-03     | Phase 1 | Completed   |
| SCHM-04     | Phase 1 | In Progress |
| SCHM-05     | Phase 1 | In Progress |
| SCHM-06     | Phase 1 | In Progress |
| PERF-01     | Phase 2 | Pending     |
| PERF-02     | Phase 2 | Pending     |
| PERF-03     | Phase 2 | Pending     |
| PERF-04     | Phase 2 | Pending     |
| INTY-01     | Phase 3 | Pending     |
| INTY-02     | Phase 3 | Pending     |
| INTY-03     | Phase 3 | Pending     |
| INTY-04     | Phase 3 | Pending     |
| TYPE-01     | Phase 4 | Pending     |
| TYPE-02     | Phase 4 | Pending     |
| TYPE-03     | Phase 4 | Pending     |
| TYPE-04     | Phase 4 | Pending     |

**Coverage:**

- v1 requirements: 18 total
- Mapped to phases: 18
- Unmapped: 0 ✓

---

_Requirements defined: 2026-03-11_
_Last updated: 2026-03-11 after milestone creation_
