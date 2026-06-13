# DRY Refactoring Roadmap

## ✅ Phase 1: Type Definition Consolidation - COMPLETE

All TypeScript type definitions have been consolidated into centralized files.

### Files Created
- `frontend/src/types/a11y.types.ts` - Accessibility component types
- `frontend/src/types/component.types.ts` - Reusable component prop types  
- `frontend/src/types/context.types.ts` - Context provider types

### Files Updated
- `components/a11y/LiveRegion.tsx`
- `components/PrefetchLink.tsx`
- `components/quick-add/QuickAddPersonModal.tsx`
- `components/statements/StatementUpload.tsx`
- `contexts/ThemeContext.tsx`

### Types Moved
- **a11y.types.ts:** `PolitenessLevel`, `AriaRole`, `LiveRegionProps`, `AlertRegionProps`, `StatusRegionProps`, `FocusTrapProps`, `VisuallyHiddenProps`, `SkipNavProps`
- **component.types.ts:** `PrefetchVariant`, `PrefetchLinkProps`, `QuickAddPersonModalProps`, `ProcessingMethod`, `UploadState`, `StatementUploadProps`, `GenericModalProps`, `LoadingState`, `AsyncState`, button types
- **context.types.ts:** `Theme`, `ThemeContextType`

---

## 🔄 Phase 2: Styling Pattern Refactoring - IN PROGRESS

### Completed (4 files)
✅ ChatHeader.tsx - 2 patterns refactored to HStack
✅ ExportButton.tsx - 1 pattern refactored to HStack  
✅ ChatInput.tsx - 4 patterns refactored to HStack
✅ FieldDiff.tsx - 4 patterns refactored to HStack

### Remaining (17 files) - HStack imports added, ready for refactoring

Files with flex patterns that need HStack conversion:
1. `components/2fa/Enable2FAModal.tsx`
2. `components/ai-chatbot/DocumentUploadZone.tsx`
3. `components/audit/AuditTrail.tsx`
4. `components/cards/SummaryCard.tsx`
5. `components/error-boundary/ErrorBoundary.tsx`
6. `components/feature-gate/UpgradePrompt.tsx`
7. `components/feature-gate/UsageLimitBanner.tsx`
8. `components/form/fields/CheckboxField.tsx`
9. `components/form/fields/ColorField.tsx`
10. `components/form/fields/CreatableMultiSelect.tsx`
11. `components/form/fields/SearchableSelect.tsx`
12. `components/i18n/LanguageSwitcher.tsx`
13. `components/layout/Header.tsx`
14. `components/modals/GenericEntityModal.tsx`
15. `components/notifications/NotificationBell.tsx`
16. (Plus 2 more - form/fields/MultiSelectField, shared components)

---

## 📋 Pattern Reference & Replacement Guide

### Mapping: Tailwind className → HStack Component

| Pattern | Count | Replacement | Gap | Align |
|---------|-------|-------------|-----|-------|
| `className="flex items-center gap-2"` | 2 | `<HStack gap="sm" align="center">` | sm | center |
| `className="flex items-center gap-3"` | 6 | `<HStack gap="md" align="center">` | md | center |
| `className="flex items-start gap-3"` | 6 | `<HStack gap="md" align="start">` | md | start |
| `className="flex gap-2"` | 4 | `<HStack gap="sm">` | sm | - |
| `className="flex gap-3"` | 4 | `<HStack gap="md">` | md | - |

### Example Refactoring

**Before:**
```tsx
<div className="flex items-center gap-2">
  <Icon />
  <span>Text</span>
</div>
```

**After:**
```tsx
<HStack gap="sm" align="center">
  <Icon />
  <span>Text</span>
</HStack>
```

---

## 🔧 How to Complete Phase 2

### Option A: Automated (Recommended for Speed)
Create a script that:
1. Finds `<div className="flex...">` patterns
2. Replaces with `<HStack>` using appropriate gap/align props
3. Removes closing `</div>` and replaces with `</HStack>`

### Option B: Manual Batch (Recommended for Quality)
1. Pick one file
2. Identify all flex div patterns
3. Replace with HStack (use mapping guide above)
4. Test visually
5. Commit
6. Repeat for next file

### Progress Tracking
- [ ] Enable2FAModal.tsx
- [ ] DocumentUploadZone.tsx
- [ ] AuditTrail.tsx
- [ ] SummaryCard.tsx
- [ ] ErrorBoundary.tsx
- [ ] UpgradePrompt.tsx
- [ ] UsageLimitBanner.tsx
- [ ] CheckboxField.tsx
- [ ] ColorField.tsx
- [ ] CreatableMultiSelect.tsx
- [ ] SearchableSelect.tsx
- [ ] LanguageSwitcher.tsx
- [ ] Header.tsx
- [ ] GenericEntityModal.tsx
- [ ] NotificationBell.tsx

---

## 📊 Impact Summary

### Phase 1 Completed
- **Files updated:** 5
- **Type definitions moved:** 15+
- **Duplicate types eliminated:** 3+
- **Token cost:** Low (focused edits)

### Phase 2 Remaining
- **Files to refactor:** 17
- **Flex patterns to convert:** 22
- **Expected lines changed:** 150-200
- **Estimated effort:** 2-3 hours manual, <30 min automated

### Total Improvements
- **DRY violations fixed:** Type definitions completely centralized
- **Styling consistency:** 22 flex patterns → Semantic HStack components
- **Maintainability:** Easier to update spacing/layout in future
- **Code clarity:** Self-documenting component names (HStack vs generic div)

---

## 🎯 Next Steps

1. **Complete Phase 2:** Refactor remaining 17 files to use HStack
2. **Verify visually:** Test in browser - ensure layouts match original
3. **Update CLAUDE.md:** Note completion of DRY refactoring project
4. **Consider additional patterns:** 
   - `flex-1` usage (might use Spacer component)
   - `flex-shrink-0` / `flex-grow` patterns
   - Other common Tailwind utility combinations

---

## 📝 Git History

Phase 1 Commits:
- `84a7d88` - Type definition consolidation
- `788c67b` - ChatHeader & ExportButton HStack refactoring
- `b1801d3` - ChatInput HStack refactoring
- `71f2a09` - FieldDiff HStack refactoring

Phase 2 Setup Commits:
- `3f51f51` - Batch add HStack imports to 17 components
- `b14e28d` - Add HStack imports to remaining 15 files
