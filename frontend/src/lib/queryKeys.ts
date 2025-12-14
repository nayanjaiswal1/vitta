/**
 * Centralized React Query keys
 *
 * Benefits:
 * - Type-safe query keys with autocomplete
 * - Single source of truth prevents typos
 * - Easy cache invalidation with queryClient.invalidateQueries()
 * - Better organization and discoverability
 *
 * Usage:
 * ```ts
 * const { data } = useQuery({
 *   queryKey: queryKeys.transactions.list(filters),
 *   queryFn: () => transactionsApi.getAll(filters)
 * });
 *
 * // Invalidate all transaction queries
 * queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
 * ```
 */

export const queryKeys = {
  // Transactions
  transactions: {
    all: ['transactions'] as const,
    lists: () => [...queryKeys.transactions.all, 'list'] as const,
    list: (filters: unknown) => [...queryKeys.transactions.lists(), filters] as const,
    details: () => [...queryKeys.transactions.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.transactions.details(), id] as const,
    stats: (startDate: string, endDate: string) =>
      [...queryKeys.transactions.all, 'stats', startDate, endDate] as const,
    duplicates: (transactionId: string) =>
      [...queryKeys.transactions.all, 'duplicates', transactionId] as const,
  },

  // Accounts
  accounts: {
    all: ['accounts'] as const,
    lists: () => [...queryKeys.accounts.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.accounts.lists(), filters] as const,
    details: () => [...queryKeys.accounts.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.accounts.details(), id] as const,
  },

  // Budgets
  budgets: {
    all: ['budgets'] as const,
    lists: () => [...queryKeys.budgets.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.budgets.lists(), filters] as const,
    active: () => [...queryKeys.budgets.all, 'active'] as const,
    details: () => [...queryKeys.budgets.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.budgets.details(), id] as const,
  },

  // Categories
  categories: {
    all: ['categories'] as const,
    lists: () => [...queryKeys.categories.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.categories.lists(), filters] as const,
    tree: () => [...queryKeys.categories.all, 'tree'] as const,
  },

  // Tags
  tags: {
    all: ['tags'] as const,
    lists: () => [...queryKeys.tags.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.tags.lists(), filters] as const,
  },

  // Lend/Borrow
  lendBorrow: {
    all: ['lend-borrow'] as const,
    lists: () => [...queryKeys.lendBorrow.all, 'list'] as const,
    list: (filters: unknown, search: string) =>
      [...queryKeys.lendBorrow.lists(), filters, search] as const,
    summary: () => [...queryKeys.lendBorrow.all, 'summary'] as const,
    details: () => [...queryKeys.lendBorrow.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.lendBorrow.details(), id] as const,
  },

  // Groups
  groups: {
    all: ['groups'] as const,
    lists: () => [...queryKeys.groups.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.groups.lists(), filters] as const,
    details: () => [...queryKeys.groups.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.groups.details(), id] as const,
    members: (groupId: string) => [...queryKeys.groups.all, 'members', groupId] as const,
  },

  // Shared Expenses
  sharedExpenses: {
    all: ['shared-expenses'] as const,
    lists: () => [...queryKeys.sharedExpenses.all, 'list'] as const,
    list: (groupId: string) => [...queryKeys.sharedExpenses.lists(), groupId] as const,
    details: () => [...queryKeys.sharedExpenses.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.sharedExpenses.details(), id] as const,
  },

  // Dashboard
  dashboard: {
    all: ['dashboard'] as const,
    stats: () => [...queryKeys.dashboard.all, 'stats'] as const,
    recentTransactions: (limit?: number) =>
      [...queryKeys.dashboard.all, 'recent-transactions', limit] as const,
    portfolio: () => [...queryKeys.dashboard.all, 'portfolio'] as const,
    netWorth: (period?: string) => [...queryKeys.dashboard.all, 'net-worth', period] as const,
  },

  // Reports
  reports: {
    all: ['reports'] as const,
    income: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'income', startDate, endDate] as const,
    expense: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'expense', startDate, endDate] as const,
    categoryBreakdown: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'category-breakdown', startDate, endDate] as const,
    trends: (period: string) => [...queryKeys.reports.all, 'trends', period] as const,
  },

  // Insights
  insights: {
    all: ['insights'] as const,
    spending: () => [...queryKeys.insights.all, 'spending'] as const,
    savings: () => [...queryKeys.insights.all, 'savings'] as const,
    patterns: () => [...queryKeys.insights.all, 'patterns'] as const,
  },

  // AI/Chatbot
  ai: {
    all: ['ai'] as const,
    conversations: () => [...queryKeys.ai.all, 'conversations'] as const,
    conversation: (id: string) => [...queryKeys.ai.all, 'conversation', id] as const,
    suggestions: () => [...queryKeys.ai.all, 'suggestions'] as const,
  },

  // Notifications
  notifications: {
    all: ['notifications'] as const,
    unread: () => [...queryKeys.notifications.all, 'unread'] as const,
    count: () => [...queryKeys.notifications.all, 'count'] as const,
  },

  // User
  user: {
    all: ['user'] as const,
    profile: () => [...queryKeys.user.all, 'profile'] as const,
    preferences: () => [...queryKeys.user.all, 'preferences'] as const,
    subscription: () => [...queryKeys.user.all, 'subscription'] as const,
  },
} as const;

/**
 * Helper function to invalidate all queries for a specific resource
 *
 * Usage:
 * ```ts
 * // Invalidate all transaction queries
 * queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
 *
 * // Invalidate specific transaction lists
 * queryClient.invalidateQueries({ queryKey: queryKeys.transactions.lists() });
 * ```
 */
export type QueryKeys = typeof queryKeys;
