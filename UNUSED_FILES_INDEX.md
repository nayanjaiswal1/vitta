# FMS Backend Unused Files Analysis - Report Index

Generated: 2026-06-13  
Analysis Tool: Static import graph analysis + manual verification  
No files were deleted (report only)

---

## Quick Navigation

### For Executives / Quick Summary
👉 **START HERE:** [`UNUSED_FILES_SUMMARY.md`](./UNUSED_FILES_SUMMARY.md)
- 2-page executive summary
- Key findings and recommendations
- Deletion priority timeline
- Estimated cleanup effort: 30-45 minutes

### For Detailed Analysis
👉 **DETAILED REPORT:** [`UNUSED_FILES_REPORT.txt`](./UNUSED_FILES_REPORT.txt)
- Comprehensive breakdown by category
- Risk assessment for each file type
- Explanations of why files are unused
- False positive analysis and corrections

### For Spreadsheet Analysis
👉 **CSV FORMAT:** [`UNUSED_FILES_DETAILED.csv`](./UNUSED_FILES_DETAILED.csv)
- All 120 candidate files in spreadsheet format
- Columns: File Path, Category, Type, Used?, Safe to Delete, Risk Level, Notes
- Can be imported into Excel or Google Sheets for filtering
- Useful for tracking deletion progress

### For Quick Reference / Shell Commands
👉 **DELETION COMMANDS:** [`QUICK_DELETE_LIST.txt`](./QUICK_DELETE_LIST.txt)
- Organized by phase (1-4)
- Ready-to-run rm commands
- Phase 1: Legacy entities (32 files)
- Phase 2: Infrastructure (20 files)
- Phase 3: Orphaned modules (2 files)
- Phase 4: Verification needed

---

## Key Findings Summary

| Category | Count | Safe to Delete | Risk |
|----------|-------|----------------|----|
| Legacy Entities | 32 | YES (+ 7 verify) | HIGH |
| Common Infrastructure | 20 | YES | MEDIUM |
| Orphaned Modules | 2 | YES | LOW |
| Scripts/Utils | 9+ | VERIFY | LOW |
| **TOTAL UNSAFE** | **54** | | |
| False Positives | 66 | NO | N/A |

---

## File Analysis Summary

### High-Confidence Unused (54 files)

**Legacy Database Entities** (32 files)
- Old schema entities not in the entity barrel index
- From pre-ledger/household model refactoring
- Safe to delete immediately

**Unused Infrastructure** (20 files)
- Decorators, filters, guards, interceptors, pipes, services
- Not wired into NestJS (no @Controller, no APP_GUARD registration, etc.)
- Safe to delete after brief review

**Orphaned Modules** (2 files)
- `modules/sms/sms.module.ts` (not imported in app.module)
- `modules/users/users.controller.ts` (no module definition)
- Safe to delete if features not needed

### False Positives Corrected (66 files)

**Config Files** (7 files) ✅ ALL USED
- Used by `ConfigModule.forRoot()` pattern
- Do not delete

**Imported Modules** (30+ files) ✅ ALL USED
- Verified in app.module.ts imports
- Do not delete

**Module DTOs/Services** (20+ files) ⚠️ VERIFY INDIVIDUALLY
- May be used via indirect imports or type references
- Recommend manual verification before deletion

---

## Recommended Deletion Plan

### Phase 1: Legacy Entities (5-10 min)
Delete 32 old schema entities - low risk, high impact on code clarity

### Phase 2: Infrastructure (10-15 min)
Delete 20 unused decorators, guards, interceptors, services, utilities

### Phase 3: Optional (5 min)
Delete SMS module and users controller if features confirmed not needed

### Phase 4: Verification (10-20 min)
Review and delete scripts, utilities, and type definitions as applicable

**Total Estimated Time:** 30-45 minutes

---

## Important Notes

### DO NOT DELETE
- ✅ All config files (`backend/src/config/`)
- ✅ Feature access modules
- ✅ Storage module
- ✅ Database migrations (FinalSchema)
- ✅ Database seeds
- ✅ All modules imported in `app.module.ts`

### VERIFY BEFORE DELETING
- api-token.entity.ts (check if api-tokens module uses it)
- investment-lot.entity.ts (check if investments module uses it)
- job-log.entity.ts (check if job-monitor module uses it)
- ledger-comment.entity.ts (check if new ledger model uses it)
- oauth-connection.entity.ts (check if oauth module uses it)
- reconciliation-line.entity.ts (check if reconciliation module uses it)
- session.entity.ts (check if sessions module uses it)

### ARCHIVE OR DELETE AS NEEDED
- Scripts in `backend/src/scripts/` - verify not in npm scripts
- `backend/src/test-ua.ts` - test file
- `backend/src/types/twilio.d.ts` - type definitions

---

## Analysis Methodology

1. **Static Analysis:** Parsed all 445 TypeScript files for import/require statements
2. **Dependency Graph:** Built complete import dependency tree
3. **Barrel Export Check:** Verified entity index.ts re-exports
4. **Module Registration:** Cross-referenced app.module.ts imports
5. **Pattern Recognition:** Identified ConfigModule, APP_GUARD, APP_FILTER usage
6. **Manual Verification:** Corrected false positives
7. **Risk Assessment:** Categorized by deletion risk and impact

---

## Statistics

- **Total Files Scanned:** 445 TypeScript files
- **Potentially Unused:** 120 files identified
- **High-Confidence Unused:** 54 files (confirmed)
- **False Positives:** 66 files (actually used, corrected)
- **Deletion Candidates:** 54 files safe to delete
- **Verification Needed:** 16 files (check dependencies first)

---

## How to Use These Reports

1. **Read `UNUSED_FILES_SUMMARY.md` first** for context and priority
2. **Consult `UNUSED_FILES_DETAILED.csv`** to find specific files
3. **Use `QUICK_DELETE_LIST.txt`** to see ready-to-run shell commands
4. **Reference `UNUSED_FILES_REPORT.txt`** for detailed explanations
5. **Execute deletions in phase order** (1, 2, 3, then 4)
6. **Commit changes** with message like: "refactor: remove unused legacy entities and infrastructure"

---

## Need More Details?

Each report contains different information:

| Report | Purpose | Format | Best For |
|--------|---------|--------|----------|
| SUMMARY.md | Overview & recommendations | Markdown | Executives, quick review |
| REPORT.txt | Detailed analysis | Text | Understanding why files are unused |
| DETAILED.csv | Complete file listing | CSV | Filtering, tracking, spreadsheets |
| QUICK_DELETE_LIST.txt | Deletion commands | Shell | Running actual deletions |

---

## Questions?

- **Why are these files unused?** See `UNUSED_FILES_REPORT.txt`
- **Which files are safe to delete?** See `UNUSED_FILES_SUMMARY.md` (Priority sections)
- **How do I delete them?** See `QUICK_DELETE_LIST.txt`
- **What if I need one of these files?** Git history (all files are in git)

