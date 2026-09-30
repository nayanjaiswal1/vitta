// Core API client
export { api } from './core';
export type { ApiResponse } from './core';

// Auth & Sessions
export { authApi } from './auth.api';
export { sessionsApi } from './sessions.api';

// Core Financial
export { accountsApi } from './accounts.api';
export { transactionsApi } from './transactions.api';

// Organization
export { categoriesApi, tagsApi } from './categories.api';
export type { CategoryUsage } from './categories.api';
export { budgetsApi } from './budgets.api';
export { settingsApi } from './settings.api';

// Groups & Sharing
export { groupsApi } from './groups.api';
export { lendBorrowApi, sharedExpensesApi } from './lendBorrow.api';
export { splitwiseApi } from './splitwise.api';
export type { SplitwiseStatus } from './splitwise.api';

// Investments
export { investmentsApi } from './investments.api';

// Notifications & Reminders
export { notificationsApi, remindersApi } from './notifications.api';

// Analytics & Insights
export { analyticsApi } from './analytics.api';
export { insightsApi } from './insights.api';

// AI & Smart Features
export { aiApi } from './ai.api';
export { chatApi } from './chat.api';
export { documentProcessingApi } from './documentProcessing.api';

// Admin & Audit
export { adminApi, auditApi } from './admin.api';

// Import/Export & Email
export { importApi, exportApi, emailApi } from './importExport.api';

// GDPR
export { gdprApi } from './gdpr.api';

// Reports & Reconciliation
export { reportsApi } from './reports.api';
export { balanceSnapshotsApi } from './balanceSnapshots.api';

// Alias for backward compatibility
import { api as axiosClient } from './core';
export const apiClient = axiosClient;
