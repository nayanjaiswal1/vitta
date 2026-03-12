# Roadmap: Schema Fixes & Optimization

## Phases

- [x] **Phase 1: Schema Corrections** - Fix entity-to-migration mismatches
- [x] **Phase 2: Performance Optimization** - Add indexes and optimize queries
- [ ] **Phase 3: Data Integrity** - Add constraints and improve relationships
- [ ] **Phase 4: Type Safety** - Align TypeScript types with database schema

## Phase Details

### Phase 1: Schema Corrections

**Goal**: Fix broken schema - align entities with migrations by adding missing columns

**Depends on**: Nothing (first phase)

**Requirements**: SCHM-01, SCHM-02, SCHM-03, SCHM-04, SCHM-05, SCHM-06

**Success Criteria** (what must be TRUE):

1. Typeorm sync detects no schema differences between entities and database
2. All user phone fields are properly persisted to database
3. Transaction review fields (reviewRequired, reviewNotes, status, scope, direction) are stored correctly
4. Payment mode is properly stored and retrieved
5. Account primary flag and descriptions are persisted
6. Category hierarchies work correctly with parent relationships

**Plans**: 2 plans

Plans:

- [x] 02-01-PLAN.md — User phone fields and transaction review/status fields
- [x] 02-02-PLAN.md — Account, category, and subscription fields

---

### Phase 2: Performance Optimization

**Goal**: Improve query performance with strategic indexes

**Depends on**: Phase 1

**Requirements**: PERF-01, PERF-02, PERF-03, PERF-04

**Success Criteria** (what must be TRUE):

1. Common transaction queries (by user + date range) use index
2. Account balance queries perform efficiently
3. Soft-deleted queries don't impact performance
4. No N+1 queries in transaction listing endpoints

**Plans**: 2 plans

Plans:

- [x] 03-01-PLAN.md — Composite indexes and foreign key indexes
- [x] 03-02-PLAN.md — Partial indexes and N+1 query optimization

---

### Phase 3: Data Integrity

**Goal**: Add constraints to prevent invalid data

**Depends on**: Phase 2

**Requirements**: INTY-01, INTY-02, INTY-03, INTY-04

**Success Criteria** (what must be TRUE):

1. Foreign keys prevent orphaned records
2. Unique constraints prevent duplicate emails/phones
3. Invalid enum values are rejected at DB level
4. Computed columns are properly maintained

**Plans**: 2 plans

Plans:

- [ ] 04-01-PLAN.md — Foreign key and unique constraints
- [ ] 04-02-PLAN.md — Enum constraints and computed columns

---

### Phase 4: Type Safety

**Goal**: Align TypeScript types with database schema

**Depends on**: Phase 3

**Requirements**: TYPE-01, TYPE-02, TYPE-03, TYPE-04

**Success Criteria** (what must be TRUE):

1. No `any` types in entity definitions
2. TypeScript enums match PostgreSQL enums exactly
3. Delete operations properly cascade or restrict
4. Default values in DB match entity defaults

**Plans**: 2 plans

Plans:

- [ ] 05-01-PLAN.md — Remove any types and align enums
- [ ] 05-02-PLAN.md — Verify delete cascades and default values

---

## Coverage

| Phase                  | Requirements                                         | Status      |
| ---------------------- | ---------------------------------------------------- | ----------- |
| 1 - Schema Corrections | SCHM-01, SCHM-02, SCHM-03, SCHM-04, SCHM-05, SCHM-06 | Complete    |
| 2 - Performance        | PERF-01, PERF-02, PERF-03, PERF-04                   | Complete    |
| 3 - Data Integrity     | INTY-01, INTY-02, INTY-03, INTY-04                   | Not started |
| 4 - Type Safety        | TYPE-01, TYPE-02, TYPE-03, TYPE-04                   | Not started |

**Total**: 16/16 requirements mapped ✓

---

## Progress

| Phase                 | Plans Complete | Status      | Completed  |
| --------------------- | -------------- | ----------- | ---------- |
| 1. Schema Corrections | 2/2            | Complete    | 2026-03-11 |
| 2. Performance        | 2/2            | Complete    | 2026-03-11 |
| 3. Data Integrity     | 0/2            | Not started | -          |
| 4. Type Safety        | 0/2            | Not started | -          |

---

_Last updated: 2026-03-12_
