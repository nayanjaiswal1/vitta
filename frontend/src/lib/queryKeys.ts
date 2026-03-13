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
  // ============================================
  // Core Entities (already existed)
  // ============================================

  // Transactions
  transactions: {
    all: ['transactions'] as const,
    lists: () => [...queryKeys.transactions.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.transactions.lists(), filters] as const,
    details: () => [...queryKeys.transactions.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.transactions.details(), id] as const,
    stats: (startDate: string, endDate: string) =>
      [...queryKeys.transactions.all, 'stats', startDate, endDate] as const,
    duplicates: (threshold?: number, timeWindow?: number) =>
      [...queryKeys.transactions.all, 'duplicates', threshold, timeWindow] as const,
    duplicatesCount: () => [...queryKeys.transactions.all, 'duplicates-count'] as const,
    // Related entity queries
    byAccount: (accountId: string) =>
      [...queryKeys.transactions.all, 'by-account', accountId] as const,
    byCategory: (categoryId: string) =>
      [...queryKeys.transactions.all, 'by-category', categoryId] as const,
    byTag: (tagId: string) => [...queryKeys.transactions.all, 'by-tag', tagId] as const,
    source: (transactionId: string) =>
      [...queryKeys.transactions.all, 'source', transactionId] as const,
  },

  // Accounts
  accounts: {
    all: ['accounts'] as const,
    lists: () => [...queryKeys.accounts.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.accounts.lists(), filters] as const,
    details: () => [...queryKeys.accounts.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.accounts.details(), id] as const,
    transactions: (accountId: string) =>
      [...queryKeys.accounts.detail(accountId), 'transactions'] as const,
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
    detail: (id: string) => [...queryKeys.categories.all, 'detail', id] as const,
  },

  // Tags
  tags: {
    all: ['tags'] as const,
    lists: () => [...queryKeys.tags.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.tags.lists(), filters] as const,
    detail: (id: string) => [...queryKeys.tags.all, 'detail', id] as const,
  },

  // Lend/Borrow
  lendBorrow: {
    all: ['lend-borrow'] as const,
    lists: () => [...queryKeys.lendBorrow.all, 'list'] as const,
    list: (filters: unknown, search?: string) =>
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
    expenses: (groupId: string) => [...queryKeys.groups.all, 'expenses', groupId] as const,
    balances: (groupId: string) => [...queryKeys.groups.all, 'balances', groupId] as const,
    transactions: (groupId: string) => [...queryKeys.groups.all, 'transactions', groupId] as const,
    presence: (groupId: string) => [...queryKeys.groups.all, 'presence', groupId] as const,
  },

  // Shared Expenses
  sharedExpenses: {
    all: ['shared-expenses'] as const,
    lists: () => [...queryKeys.sharedExpenses.all, 'list'] as const,
    list: (groupId: string) => [...queryKeys.sharedExpenses.lists(), groupId] as const,
    details: () => [...queryKeys.sharedExpenses.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.sharedExpenses.details(), id] as const,
    consolidated: () => [...queryKeys.sharedExpenses.all, 'consolidated'] as const,
  },

  // ============================================
  // Dashboard & Analytics
  // ============================================

  dashboard: {
    all: ['dashboard'] as const,
    stats: () => [...queryKeys.dashboard.all, 'stats'] as const,
    recentTransactions: (limit?: number) =>
      [...queryKeys.dashboard.all, 'recent-transactions', limit] as const,
    portfolio: () => [...queryKeys.dashboard.all, 'portfolio'] as const,
    netWorth: (period?: string) => [...queryKeys.dashboard.all, 'net-worth', period] as const,
    bills: () => [...queryKeys.dashboard.all, 'bills'] as const,
    goals: () => [...queryKeys.dashboard.all, 'goals'] as const,
  },

  analytics: {
    all: ['analytics'] as const,
    cashFlow: (period?: string) => [...queryKeys.analytics.all, 'cash-flow', period] as const,
    overview: (startDate: string, endDate: string) =>
      [...queryKeys.analytics.all, 'overview', startDate, endDate] as const,
    comparison: (startDate: string, endDate: string) =>
      [...queryKeys.analytics.all, 'comparison', startDate, endDate] as const,
    trends: (startDate: string, endDate: string) =>
      [...queryKeys.analytics.all, 'trends', startDate, endDate] as const,
    categoryStats: (params?: unknown) =>
      [...queryKeys.analytics.all, 'category-stats', params] as const,
  },

  // ============================================
  // Reports & Insights
  // ============================================

  reports: {
    all: ['reports'] as const,
    list: (query?: unknown) => [...queryKeys.reports.all, 'list', query] as const,
    detail: (id: string) => [...queryKeys.reports.all, 'detail', id] as const,
    income: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'income', startDate, endDate] as const,
    expense: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'expense', startDate, endDate] as const,
    categoryBreakdown: (startDate: string, endDate: string) =>
      [...queryKeys.reports.all, 'category-breakdown', startDate, endDate] as const,
    trends: (period: string) => [...queryKeys.reports.all, 'trends', period] as const,
    templates: () => [...queryKeys.reports.all, 'templates'] as const,
    generated: (reportId?: string) => [...queryKeys.reports.all, 'generated', reportId] as const,
    preview: (id: string) => [...queryKeys.reports.all, 'preview', id] as const,
  },

  insights: {
    all: ['insights'] as const,
    spending: () => [...queryKeys.insights.all, 'spending'] as const,
    savings: () => [...queryKeys.insights.all, 'savings'] as const,
    patterns: () => [...queryKeys.insights.all, 'patterns'] as const,
    budget: () => [...queryKeys.insights.all, 'budget'] as const,
    anomalies: (options?: unknown) => [...queryKeys.insights.all, 'anomalies', options] as const,
    trends: () => [...queryKeys.insights.all, 'trends'] as const,
    health: () => [...queryKeys.insights.all, 'health'] as const,
    predictions: () => [...queryKeys.insights.all, 'predictions'] as const,
    withOptions: (options?: unknown) => [...queryKeys.insights.all, options] as const,
  },

  // ============================================
  // AI & Chat
  // ============================================

  ai: {
    all: ['ai'] as const,
    conversations: () => [...queryKeys.ai.all, 'conversations'] as const,
    conversation: (id: string) => [...queryKeys.ai.all, 'conversation', id] as const,
    suggestions: () => [...queryKeys.ai.all, 'suggestions'] as const,
    chatSuggestions: () => [...queryKeys.ai.all, 'chat-suggestions'] as const,
  },

  aiChat: {
    all: ['ai-chat'] as const,
    suggestions: () => [...queryKeys.aiChat.all, 'suggestions'] as const,
  },

  // ============================================
  // Notifications
  // ============================================

  notifications: {
    all: ['notifications'] as const,
    list: (filter?: unknown) => [...queryKeys.notifications.all, 'list', filter] as const,
    unread: () => [...queryKeys.notifications.all, 'unread'] as const,
    count: () => [...queryKeys.notifications.all, 'count'] as const,
    unreadCount: () => [...queryKeys.notifications.all, 'unread-count'] as const,
  },

  // ============================================
  // User & Auth
  // ============================================

  user: {
    all: ['user'] as const,
    profile: () => [...queryKeys.user.all, 'profile'] as const,
    preferences: () => [...queryKeys.user.all, 'preferences'] as const,
    subscription: () => [...queryKeys.user.all, 'subscription'] as const,
    search: (searchQuery: string) => [...queryKeys.user.all, 'search', searchQuery] as const,
    connections: () => [...queryKeys.user.all, 'connections'] as const,
  },

  sessions: {
    all: ['sessions'] as const,
    list: () => [...queryKeys.sessions.all, 'list'] as const,
  },

  // ============================================
  // Subscriptions & Billing
  // ============================================

  subscription: {
    all: ['subscription'] as const,
    current: () => [...queryKeys.subscription.all, 'current'] as const,
    usage: () => [...queryKeys.subscription.all, 'usage'] as const,
    addons: () => [...queryKeys.subscription.all, 'addons'] as const,
  },

  // ============================================
  // Email & OAuth
  // ============================================

  emailConnections: {
    all: ['email-connections'] as const,
    list: () => [...queryKeys.emailConnections.all, 'list'] as const,
  },

  oauthConnections: {
    all: ['oauth-connections'] as const,
    list: () => [...queryKeys.oauthConnections.all, 'list'] as const,
  },

  email: {
    all: ['email'] as const,
    messages: (status?: string, hasTransactions?: boolean, page?: number) =>
      [...queryKeys.email.all, 'messages', status, hasTransactions, page] as const,
    message: (emailId: string) => [...queryKeys.email.all, 'message', emailId] as const,
  },

  // ============================================
  // Reconciliation & Statements
  // ============================================

  reconciliation: {
    all: ['reconciliation'] as const,
    history: (accountId: string) =>
      [...queryKeys.reconciliation.all, 'history', accountId] as const,
    detail: (id: string) => [...queryKeys.reconciliation.all, 'detail', id] as const,
    list: () => [...queryKeys.reconciliation.all, 'list'] as const,
  },

  statements: {
    all: ['statements'] as const,
    byAccount: (accountId: string) =>
      [...queryKeys.statements.all, 'by-account', accountId] as const,
    history: () => [...queryKeys.statements.all, 'history'] as const,
    detail: (id: string) => [...queryKeys.statements.all, 'detail', id] as const,
    transactions: (statementId: string) =>
      [...queryKeys.statements.all, 'transactions', statementId] as const,
  },

  // ============================================
  // Investments
  // ============================================

  investments: {
    all: ['investments'] as const,
    lists: () => [...queryKeys.investments.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.investments.lists(), filters] as const,
    portfolio: () => [...queryKeys.investments.all, 'portfolio'] as const,
    details: () => [...queryKeys.investments.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.investments.details(), id] as const,
  },

  // ============================================
  // Budget Progress & Alerts
  // ============================================

  budgetProgress: {
    all: ['budget-progress'] as const,
    byBudget: (budgetId: string) => [...queryKeys.budgetProgress.all, 'budget', budgetId] as const,
  },

  budgetAlerts: {
    all: ['budget-alerts'] as const,
    list: () => [...queryKeys.budgetAlerts.all, 'list'] as const,
  },

  monthlySummaries: {
    all: ['monthly-summaries'] as const,
    byYear: (year: number) => [...queryKeys.monthlySummaries.all, 'year', year] as const,
  },

  budgetsByMonth: {
    all: ['budgets-by-month'] as const,
    list: (year: number, month: number) =>
      [...queryKeys.budgetsByMonth.all, 'list', year, month] as const,
  },

  // ============================================
  // Admin & Jobs
  // ============================================

  admin: {
    all: ['admin'] as const,
    users: (page?: number) => [...queryKeys.admin.all, 'users', page] as const,
  },

  jobs: {
    all: ['jobs'] as const,
    list: (query?: unknown) => [...queryKeys.jobs.all, 'list', query] as const,
    statistics: () => [...queryKeys.jobs.all, 'statistics'] as const,
    detail: (id: string) => [...queryKeys.jobs.all, 'detail', id] as const,
    status: (jobId: string) => [...queryKeys.jobs.all, 'status', jobId] as const,
    logs: (id: string) => [...queryKeys.jobs.all, 'logs', id] as const,
  },

  queues: {
    all: ['queues'] as const,
    list: () => [...queryKeys.queues.all, 'list'] as const,
    status: (queueName: string) => [...queryKeys.queues.all, 'status', queueName] as const,
  },

  systemSettings: {
    all: ['system-settings'] as const,
    list: () => [...queryKeys.systemSettings.all, 'list'] as const,
  },

  // ============================================
  // Audit
  // ============================================

  audit: {
    all: ['audit'] as const,
    logs: (filters?: unknown) => [...queryKeys.audit.all, 'logs', filters] as const,
    statistics: () => [...queryKeys.audit.all, 'statistics'] as const,
    entity: (entityType: string, entityId: string) =>
      [...queryKeys.audit.all, 'entity', entityType, entityId] as const,
    transaction: (transactionId: string) =>
      [...queryKeys.audit.all, 'transaction', transactionId] as const,
  },

  // ============================================
  // Balance Tracking
  // ============================================

  balanceSnapshots: {
    all: ['balance-snapshots'] as const,
    monthly: (year: number, month: number) =>
      [...queryKeys.balanceSnapshots.all, 'monthly', year, month] as const,
  },

  // ============================================
  // Households
  // ============================================

  households: {
    all: ['households'] as const,
    lists: () => [...queryKeys.households.all, 'list'] as const,
    list: (filters?: unknown) => [...queryKeys.households.lists(), filters] as const,
    details: () => [...queryKeys.households.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.households.details(), id] as const,
    summary: (id: string) => [...queryKeys.households.detail(id), 'summary'] as const,
    members: (id: string) => [...queryKeys.households.detail(id), 'members'] as const,
    invitations: (id: string) => [...queryKeys.households.detail(id), 'invitations'] as const,
    spendingLimits: (id: string) =>
      [...queryKeys.households.detail(id), 'spending-limits'] as const,
    allowances: (id: string) => [...queryKeys.households.detail(id), 'allowances'] as const,
    privacyRules: (id: string) => [...queryKeys.households.detail(id), 'privacy-rules'] as const,
  },

  invitations: {
    all: ['invitations'] as const,
    byToken: (token: string) => [...queryKeys.invitations.all, 'token', token] as const,
  },

  // ============================================
  // Import
  // ============================================

  import: {
    all: ['import'] as const,
    history: () => [...queryKeys.import.all, 'history'] as const,
    session: (sessionId: string) => [...queryKeys.import.all, 'session', sessionId] as const,
  },

  // ============================================
  // Reminders
  // ============================================

  reminders: {
    all: ['reminders'] as const,
    lists: () => [...queryKeys.reminders.all, 'list'] as const,
  },

  // ============================================
  // Data Quality
  // ============================================

  dataQuality: {
    all: ['data-quality'] as const,
    metrics: () => [...queryKeys.dataQuality.all, 'metrics'] as const,
  },

  // ============================================
  // Settings & Config
  // ============================================

  aiConfig: {
    all: ['ai-config'] as const,
    current: () => [...queryKeys.aiConfig.all, 'current'] as const,
    models: (provider?: string) => [...queryKeys.aiConfig.all, 'models', provider] as const,
  },

  // ============================================
  // Document Processing
  // ============================================

  documentProcessing: {
    all: ['document-processing'] as const,
    history: () => [...queryKeys.documentProcessing.all, 'history'] as const,
  },

  // ============================================
  // Unified Balances
  // ============================================

  unifiedBalances: {
    all: ['unified-balances'] as const,
    summary: () => [...queryKeys.unifiedBalances.all, 'summary'] as const,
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
