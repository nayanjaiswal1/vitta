// Re-export from modular API structure for backward compatibility
// New code should import directly from '@services/api' (the index file)
// Example: import { api, accountsApi, transactionsApi } from '@services/api';

export { api } from './api/core';
export type { ApiResponse } from './api/core';
export { authApi } from './api/auth.api';
export { sessionsApi } from './api/sessions.api';
export { accountsApi } from './api/accounts.api';
export { transactionsApi } from './api/transactions.api';
export { categoriesApi, tagsApi } from './api/categories.api';
export type { CategoryUsage } from './api/categories.api';
export { budgetsApi } from './api/budgets.api';
export { settingsApi } from './api/settings.api';
export { groupsApi } from './api/groups.api';
export { splitwiseApi } from './api/splitwise.api';
export type { SplitwiseStatus } from './api/splitwise.api';
export { investmentsApi } from './api/investments.api';
export { lendBorrowApi, sharedExpensesApi } from './api/lendBorrow.api';
export { notificationsApi, remindersApi } from './api/notifications.api';
export { analyticsApi } from './api/analytics.api';
export { insightsApi } from './api/insights.api';
export { aiApi } from './api/ai.api';
export { chatApi } from './api/chat.api';
export { documentProcessingApi } from './api/documentProcessing.api';
export { adminApi, auditApi } from './api/admin.api';
export { gdprApi } from './api/gdpr.api';
export { importApi, exportApi, emailApi } from './api/importExport.api';
export { mcpOAuthApi } from './api/mcp.api';
export { reportsApi } from './api/reports.api';
export { balanceSnapshotsApi } from './api/balanceSnapshots.api';

// Alias for backward compatibility
export { api as apiClient } from './api/core';

// Default export for backward compatibility with default imports
// Note: Some services (subscriptionApi, userSearch.service, featureFlagsApi) use: import api from './api'
export { api as default } from './api/core';
