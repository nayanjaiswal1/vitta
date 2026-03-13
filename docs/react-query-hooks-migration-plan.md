# Plan: Migrate React Query to Custom Hooks

## Goal

Create custom hooks for all common React Query usages to improve code reuse, maintainability, and testability.

## Current State Analysis

- **Direct useQuery/useMutation calls**: ~150+ across features
- **Existing hooks**: 3 (`useTransactions`, `useAccounts`, `useCategories`)
- **Common patterns identified**: 15+ query patterns used repeatedly

## Migration Phases

### Phase 1: Core Entity Hooks (High Priority)

Create hooks for most frequently used entities:

| Hook              | Query Keys                  | Files Using |
| ----------------- | --------------------------- | ----------- |
| `useTags`         | `['tags']`                  | 8           |
| `useAccounts`     | `['accounts']`              | 7           |
| `useCategories`   | `['categories']`            | 7           |
| `useTransactions` | `['transactions', filters]` | 6           |
| `useGroups`       | `['groups']`                | 4           |
| `useInvestments`  | `['investments']`           | 4           |

### Phase 2: Feature-Specific Hooks (Medium Priority)

Create hooks for feature-specific queries:

| Hook                  | Purpose                | Files |
| --------------------- | ---------------------- | ----- |
| `useDashboardStats`   | Dashboard statistics   | 1     |
| `useBudgets`          | Budget CRUD            | 3     |
| `useMonthlySummaries` | Budget summaries       | 1     |
| `useEmailConnections` | Email integration      | 3     |
| `useSessions`         | User sessions          | 1     |
| `useLendBorrow`       | Lend/borrow records    | 3     |
| `useSharedExpenses`   | Shared expenses        | 2     |
| `useReconciliation`   | Account reconciliation | 2     |

### Phase 3: Mutation Hooks (Medium Priority)

Wrap useMutation calls for consistent invalidation:

| Hook                   | Invalidates                |
| ---------------------- | -------------------------- |
| `useCreateTransaction` | transactions, accounts     |
| `useUpdateTransaction` | transactions, accounts     |
| `useDeleteTransaction` | transactions, accounts     |
| `useCreateBudget`      | budgets, monthly-summaries |
| `useUpdateCategory`    | categories                 |
| `useDeleteTag`         | tags                       |

### Phase 4: Complex Query Hooks (Low Priority)

Hooks requiring special logic:

- `useTransactionById`
- `useAccountById`
- `useBudgetByPeriod`
- `useCategoryStats`
- `useNetWorth`
- `useCashFlow`

---

## Implementation Pattern

### Query Hook Template

```typescript
// features/xxx/hooks/useXxx.ts
import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';

export function useXxx(params?: Params) {
  return useQuery({
    queryKey: ['xxx', params],
    queryFn: () => api.getXxx(params),
    staleTime: 5 * 60 * 1000, // 5 min
  });
}
```

### Mutation Hook Template

```typescript
// features/xxx/hooks/useXxxMutations.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/services/api';

export function useCreateXxx() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => api.createXxx(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['xxx'] });
    },
  });
}
```

---

## Task Breakdown

### Phase 1 Tasks

- [ ] 1.1 Create `useTags` hook
- [ ] 1.2 Create `useGroups` hook
- [ ] 1.3 Create `useInvestments` hook
- [ ] 1.4 Create `useLendBorrow` hook
- [ ] 1.5 Create `useSharedExpenses` hook
- [ ] 1.6 Update components to use new hooks (8 files)

### Phase 2 Tasks

- [ ] 2.1 Create `useBudgets` hook
- [ ] 2.2 Create `useMonthlySummaries` hook
- [ ] 2.3 Create `useEmailConnections` hook
- [ ] 2.4 Create `useSessions` hook
- [ ] 2.5 Create `useReconciliation` hook
- [ ] 2.6 Update components to use new hooks (10 files)

### Phase 3 Tasks

- [ ] 3.1 Create mutation hooks for transactions
- [ ] 3.2 Create mutation hooks for budgets
- [ ] 3.3 Create mutation hooks for categories/tags
- [ ] 3.4 Update components to use mutation hooks (15 files)

### Phase 4 Tasks

- [ ] 4.1 Create `useTransactionById` hook
- [ ] 4.2 Create `useAccountById` hook
- [ ] 4.3 Create analytics hooks (net worth, cash flow)
- [ ] 4.4 Update remaining components (10 files)

---

## Estimated Files to Update

| Phase     | New Hooks | Updated Components |
| --------- | --------- | ------------------ |
| 1         | 5         | 8                  |
| 2         | 5         | 10                 |
| 3         | 8         | 15                 |
| 4         | 6         | 10                 |
| **Total** | **24**    | **43**             |

---

## Migration Strategy

1. **Create hook first** - Don't break existing code
2. **Update one component at a time** - Test after each change
3. **Keep query keys consistent** - Use existing keys from components
4. **Add default staleTime** - Improve performance
5. **Handle invalidation in hooks** - Consistent cache updates

---

## Benefits

- **Consistency**: Same query keys, config across app
- **Performance**: Configurable staleTime globally
- **Maintainability**: Change API once, everywhere updates
- **Testability**: Mock hooks instead of complex queries
- **DX**: Cleaner components, focus on UI logic

---

## Timeline

- Phase 1: 30 minutes
- Phase 2: 30 minutes
- Phase 3: 45 minutes
- Phase 4: 30 minutes

**Total: ~2.5 hours**
