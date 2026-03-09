import axios, { AxiosResponse } from 'axios';
import { useAuthStore } from '@stores/authStore';
import { API_CONFIG } from '@config/api.config';

// Helper type to unwrap Axios response since our interceptor returns response.data
type UnwrapAxios<T> = T extends Promise<AxiosResponse<infer U>> ? Promise<U> : T;

// Since the response interceptor unwraps response.data, our API methods return the unwrapped data directly
type ApiResponse<T = any> = Promise<T>;

export const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Track if a refresh is in progress to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: any) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

// Request interceptor - cookies are sent automatically
api.interceptors.request.use(
  (config) => {
    // Ensure credentials are included for cookie-based auth
    config.withCredentials = true;
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor - unwraps response.data.data automatically (backend wraps in {success, data, message, timestamp})
api.interceptors.response.use(
  (response) => {
    // Backend wraps responses in {success, data, message, timestamp}
    // We need to extract the actual data from the wrapper
    const responseData = response.data;

    // Check if response is wrapped in our backend format
    if (
      responseData &&
      typeof responseData === 'object' &&
      'success' in responseData &&
      'data' in responseData
    ) {
      // Return the unwrapped data (could be array, object, or primitive)
      return responseData.data;
    }

    // Fallback: return response.data as-is (shouldn't happen with our backend)
    return responseData;
  },
  async (error) => {
    const originalRequest = error.config;

    // Don't retry if:
    // 1. Already retried (_retry flag is set)
    // 2. Request is to the refresh endpoint itself (prevent infinite loop)
    // 3. Request is to login/register endpoints
    const isRefreshEndpoint = originalRequest.url?.includes('/auth/refresh');
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register');

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isRefreshEndpoint &&
      !isAuthEndpoint
    ) {
      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            originalRequest.withCredentials = true;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh token using cookie-based refresh endpoint
        await axios.post(
          `${API_CONFIG.baseURL}${API_CONFIG.endpoints.auth.refresh}`,
          {},
          { withCredentials: true },
        );

        // Refresh succeeded, process queued requests
        processQueue();
        isRefreshing = false;

        // Retry the original request with new cookie
        originalRequest.withCredentials = true;
        return api(originalRequest);
      } catch (refreshError) {
        // Refresh failed - clear queue and logout
        processQueue(refreshError);
        isRefreshing = false;

        // Only redirect once to prevent multiple redirects
        const authStore = useAuthStore.getState();
        if (authStore.isAuthenticated) {
          authStore.logout();
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }

    // If it's a 401 on the refresh endpoint itself, just logout
    if (error.response?.status === 401 && isRefreshEndpoint) {
      const authStore = useAuthStore.getState();
      if (authStore.isAuthenticated) {
        authStore.logout();
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  },
);

// Import types
import type {
  AuthResponse,
  TwoFactorSetupResponse,
  Session,
  NotificationResponse,
  UnreadCountResponse,
  GroupWithMembers,
  AddMemberResponse,
  InsightsResponse,
  FinancialHealth,
  BulkImportResponse,
  ReportsResponse,
  Report,
  GeneratedReport,
  ReportData,
  ReportTemplate,
  AuditLogResponse,
  TransactionSource,
  Suggestion,
  Portfolio,
  Investment,
} from '@/types';

// API functions
export const authApi = {
  register: (data: any): ApiResponse<AuthResponse> => api.post('/auth/register', data),
  login: (data: any): ApiResponse<AuthResponse> => api.post('/auth/login', data),
  login2FA: (data: any): ApiResponse<AuthResponse> => api.post('/auth/login/2fa', data),
  demoLogin: (): ApiResponse<AuthResponse> => api.post('/auth/demo-login', {}),
  googleOAuth: (code: string, state?: string): ApiResponse<AuthResponse> =>
    api.post('/auth/oauth/google', { code, state }),
  getCurrentUser: (): ApiResponse<{ user: any }> => api.get('/auth/me'),
  refresh: (): ApiResponse<void> => api.post('/auth/refresh', {}),
  logout: (): ApiResponse<void> => api.post('/auth/logout', {}),
  enable2FA: (): ApiResponse<TwoFactorSetupResponse> => api.post('/auth/2fa/enable'),
  verify2FASetup: (code: string): ApiResponse<{ success: boolean }> =>
    api.post('/auth/2fa/verify-setup', { code }),
  disable2FA: (code: string): ApiResponse<{ success: boolean }> =>
    api.post('/auth/2fa/disable', { code }),
  requestPasswordReset: (email: string): ApiResponse<{ message: string }> =>
    api.post('/auth/password/reset-request', { email }),
  resetPassword: (token: string, newPassword: string): ApiResponse<{ message: string }> =>
    api.post('/auth/password/reset', { token, newPassword }),
};

export const sessionsApi = {
  getAll: (): ApiResponse<Session[]> => api.get('/sessions'),
  revoke: (sessionId: string): ApiResponse<void> => api.delete(`/sessions/${sessionId}`),
  revokeAll: (): ApiResponse<void> => api.delete('/sessions'),
};

export const accountsApi = {
  getAll: (filters?: {
    searchTerm?: string;
    accountType?: string;
    reconciliationStatus?: string;
    minBalance?: number;
    maxBalance?: number;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): ApiResponse<any> => {
    const params = new URLSearchParams();
    if (filters?.searchTerm?.trim()) params.append('searchTerm', filters.searchTerm.trim());
    if (filters?.accountType?.trim()) params.append('accountType', filters.accountType.trim());
    if (filters?.reconciliationStatus?.trim())
      params.append('reconciliationStatus', filters.reconciliationStatus.trim());
    if (filters?.minBalance !== undefined && filters.minBalance !== null)
      params.append('minBalance', String(filters.minBalance));
    if (filters?.maxBalance !== undefined && filters.maxBalance !== null)
      params.append('maxBalance', String(filters.maxBalance));
    if (filters?.page) params.append('page', String(filters.page));
    if (filters?.limit) params.append('limit', String(filters.limit));
    if (filters?.sortBy) params.append('sortBy', filters.sortBy);
    if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder);
    const query = params.toString();
    return api.get(`/accounts${query ? `?${query}` : ''}`);
  },
  getOne: (id: string): ApiResponse<any> => api.get(`/accounts/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/accounts', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/accounts/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/accounts/${id}`),
};

export const reconciliationApi = {
  startReconciliation: (data: any): ApiResponse<any> => api.post('/reconciliations/start', data),
  getReconciliation: (id: string): ApiResponse<any> => api.get(`/reconciliations/${id}`),
  getHistory: (accountId: string): ApiResponse<any[]> =>
    api.get(`/reconciliations/history/${accountId}`),
  uploadStatement: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/upload-statement`, data),
  matchTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/match`, data),
  unmatchTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/unmatch`, data),
  completeReconciliation: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/complete`, data),
  cancelReconciliation: (id: string): ApiResponse<void> =>
    api.delete(`/reconciliations/${id}/cancel`),
  adjustBalance: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reconciliations/${id}/adjust-balance`, data),
};

export const transactionsApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/transactions', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/transactions/${id}`),
  getById: (id: string): ApiResponse<any> => api.get(`/transactions/${id}`),
  getSource: (id: string): ApiResponse<TransactionSource> => api.get(`/transactions/${id}/source`),
  create: (data: any): ApiResponse<any> => api.post('/transactions', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/transactions/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/transactions/${id}`),
  getStats: (startDate: string, endDate: string): ApiResponse<any> =>
    api.get('/transactions/stats', { params: { startDate, endDate } }),
  bulkCreate: (data: any): ApiResponse<BulkImportResponse> => api.post('/transactions/bulk', data),
  bulkDelete: (ids: string[]): ApiResponse<void> => api.post('/transactions/bulk-delete', { ids }),
  mergeTransactions: (primaryId: string, duplicateIds: string[]): ApiResponse<any> =>
    api.post(`/transactions/${primaryId}/merge`, { duplicateIds }),
  unmergeTransaction: (id: string): ApiResponse<any> => api.post(`/transactions/${id}/unmerge`),
  markNotDuplicate: (id: string, comparedWithId: string): ApiResponse<void> =>
    api.post(`/transactions/${id}/mark-not-duplicate`, { comparedWithId }),
  getMergedTransactions: (id: string): ApiResponse<any[]> => api.get(`/transactions/${id}/merged`),
  addAttachments: (id: string, formData: FormData): ApiResponse<any> =>
    api.post(`/transactions/${id}/attachments`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  recordSettlement: (
    id: string,
    data: {
      fromParticipantId: string;
      toParticipantId: string;
      amount: number;
      note?: string;
      recordedAt?: string;
    },
  ): ApiResponse<any> => api.post(`/transactions/${id}/settlements`, data),
  // Transaction suggestions/patterns
  getSuggestions: (description: string, limit?: number): ApiResponse<Suggestion[]> =>
    api.get('/transactions/suggestions/search', { params: { q: description, limit } }),
  getPatterns: (activeOnly: boolean = true): ApiResponse<any[]> =>
    api.get('/transactions/patterns', { params: { activeOnly } }),
  markPatternUsed: (patternId: string): ApiResponse<void> =>
    api.post(`/transactions/patterns/${patternId}/use`),
  disablePattern: (patternId: string): ApiResponse<void> =>
    api.post(`/transactions/patterns/${patternId}/disable`),
  deletePattern: (patternId: string): ApiResponse<void> =>
    api.delete(`/transactions/patterns/${patternId}`),
  // Quick mark conversions
  convertToGroupExpense: (id: string): ApiResponse<any> =>
    api.post(`/transactions/${id}/convert-to-group-expense`),
  convertToLendBorrow: (id: string): ApiResponse<any> =>
    api.post(`/transactions/${id}/convert-to-lend-borrow`),
  parseFile: (file: File): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/transactions/parse-file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  confirmParsed: (data: {
    accountId: string;
    extractedData: Record<string, any>;
    status?: 'pending' | 'confirmed';
  }): ApiResponse<any> => api.post('/transactions/confirm-parsed', data),
  getParseJobStatus: (jobId: string): ApiResponse<any> =>
    api.get(`/transactions/parse-file/job/${jobId}`),
};

export const categoriesApi = {
  getAll: (): ApiResponse<any[]> => api.get('/categories'),
  getTree: (): ApiResponse<any[]> => api.get('/categories/tree'),
  getOne: (id: string): ApiResponse<any> => api.get(`/categories/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/categories', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/categories/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/categories/${id}`),
  reorder: (data: any): ApiResponse<void> => api.patch('/categories/reorder', data),
};

export const tagsApi = {
  getAll: (): ApiResponse<any[]> => api.get('/tags'),
  getOne: (id: string): ApiResponse<any> => api.get(`/tags/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/tags', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/tags/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/tags/${id}`),
};

export const budgetsApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/budgets', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/budgets/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/budgets', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/budgets/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/budgets/${id}`),
  getProgress: (id: string): ApiResponse<any> => api.get(`/budgets/${id}/progress`),
  checkAlerts: (): ApiResponse<any[]> => api.get('/budgets/alerts'),
  getMonthlySummaries: (year?: number): ApiResponse<any[]> =>
    api.get('/budgets/monthly-summaries', { params: { year } }),
  getBudgetsByMonth: (year: number, month: number): ApiResponse<any[]> =>
    api.get('/budgets/by-month', { params: { year, month } }),
};

export const groupsApi = {
  getAll: (): ApiResponse<any[]> => api.get('/groups'),
  getOne: (id: string): ApiResponse<GroupWithMembers> => api.get(`/groups/${id}`),
  getUnifiedBalances: (): ApiResponse<any[]> => api.get('/groups/unified-balances'),
  create: (data: any): ApiResponse<any> => api.post('/groups', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/groups/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/groups/${id}`),
  addMember: (id: string, data: any): ApiResponse<AddMemberResponse> =>
    api.post(`/groups/${id}/members`, data),
  removeMember: (id: string, memberId: string): ApiResponse<void> =>
    api.delete(`/groups/${id}/members/${memberId}`),
  updateMemberRole: (id: string, memberId: string, data: any): ApiResponse<any> =>
    api.patch(`/groups/${id}/members/${memberId}`, data),
  getExpenses: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/transactions`),
  createExpense: (id: string, data: any): ApiResponse<any> =>
    api.post(`/groups/${id}/transactions`, data),
  addTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/groups/${id}/transactions`, data),
  getBalances: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/balances`),
  getSettlements: (id: string): ApiResponse<any[]> => api.get(`/groups/${id}/settlements`),
  settleUp: (id: string, data: any): ApiResponse<any> => api.post(`/groups/${id}/settle`, data),
};

export const investmentsApi = {
  getAll: (): ApiResponse<Investment[]> => api.get('/investments'),
  getOne: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  getById: (id: string): ApiResponse<Investment> => api.get(`/investments/${id}`),
  create: (data: any): ApiResponse<Investment> => api.post('/investments', data),
  update: (id: string, data: any): ApiResponse<Investment> => api.patch(`/investments/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/investments/${id}`),
  getPortfolio: (): ApiResponse<Portfolio> => api.get('/investments/portfolio'),
  getPerformance: (id: string): ApiResponse<any> => api.get(`/investments/${id}/performance`),
};

export const lendBorrowApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/lend-borrow', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/lend-borrow/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/lend-borrow', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/lend-borrow/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/lend-borrow/${id}`),
  convertToGroup: (id: string): ApiResponse<any> => api.post(`/lend-borrow/${id}/convert-to-group`),
  recordPayment: (id: string, data: any): ApiResponse<any> =>
    api.post(`/lend-borrow/${id}/payments`, data),
  getPayments: (id: string): ApiResponse<any[]> => api.get(`/lend-borrow/${id}/payments`),
  getSummary: (): ApiResponse<any> => api.get('/lend-borrow/summary'),
};

export const sharedExpensesApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/shared-expenses', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/shared-expenses/${id}`),
  createPersonalDebt: (data: any): ApiResponse<any> =>
    api.post('/shared-expenses/personal-debt', data),
  createGroup: (data: any): ApiResponse<any> => api.post('/shared-expenses/group', data),
  update: (id: string, data: any): ApiResponse<any> => api.put(`/shared-expenses/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/shared-expenses/${id}`),
  addTransaction: (id: string, data: any): ApiResponse<any> =>
    api.post(`/shared-expenses/${id}/transactions`, data),
  getConsolidatedDebts: (): ApiResponse<any[]> => api.get('/shared-expenses/consolidated-debts'),
  checkDuplicate: (identifier: string): ApiResponse<any> =>
    api.get(`/shared-expenses/check-duplicate`, { params: { identifier } }),
};

export const notificationsApi = {
  getAll: (params?: any): ApiResponse<NotificationResponse> =>
    api.get('/notifications', { params }),
  getUnreadCount: (): ApiResponse<UnreadCountResponse> => api.get('/notifications/unread-count'),
  markAsRead: (id: string): ApiResponse<void> => api.patch(`/notifications/${id}/read`),
  markAllAsRead: (): ApiResponse<void> => api.patch('/notifications/mark-all-read'),
  delete: (id: string): ApiResponse<void> => api.delete(`/notifications/${id}`),
  getPreferences: (): ApiResponse<any> => api.get('/notifications/preferences'),
  updatePreferences: (data: any): ApiResponse<any> => api.patch('/notifications/preferences', data),
};

export const remindersApi = {
  getAll: (params?: any): ApiResponse<any[]> => api.get('/reminders', { params }),
  getOne: (id: string): ApiResponse<any> => api.get(`/reminders/${id}`),
  create: (data: any): ApiResponse<any> => api.post('/reminders', data),
  update: (id: string, data: any): ApiResponse<any> => api.patch(`/reminders/${id}`, data),
  delete: (id: string): ApiResponse<void> => api.delete(`/reminders/${id}`),
  snooze: (id: string, data: any): ApiResponse<any> => api.post(`/reminders/${id}/snooze`, data),
  dismiss: (id: string): ApiResponse<any> => api.post(`/reminders/${id}/dismiss`),
};

export const analyticsApi = {
  getSummary: (params: { startDate: string; endDate: string }): ApiResponse<any> =>
    api.get('/analytics/summary', { params }),
  getOverview: (params: any): ApiResponse<any> => api.get('/analytics/overview', { params }),
  getCategoryBreakdown: (params: any): ApiResponse<any[]> =>
    api.get('/analytics/spending/by-category', { params }),
  getTrends: (params: any): ApiResponse<any[]> => api.get('/analytics/trends/monthly', { params }),
  getComparison: (params: any): ApiResponse<any> => api.get('/analytics/comparison', { params }),
  getAccountHistory: (accountId: string, params: any): ApiResponse<any[]> =>
    api.get(`/analytics/account-history/${accountId}`, { params }),
  getNetWorth: (): ApiResponse<any> => api.get('/analytics/net-worth'),
};

export const aiApi = {
  categorize: (data: any): ApiResponse<any> => api.post('/ai/categorize', data),
  categorizeTransactions: (transactionIds: string[]): ApiResponse<any> =>
    api.post('/ai/categorize-transactions', { transactionIds }),
  parseReceipt: (data: FormData): ApiResponse<any> =>
    api.post('/ai/parse-receipt', data, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getInsights: (params: any): ApiResponse<any> => api.get('/ai/insights', { params }),
  detectDuplicates: (params?: {
    threshold?: number;
    timeWindow?: number;
    includeCategories?: boolean;
  }): ApiResponse<any[]> => api.get('/ai/detect-duplicates', { params }),
  generateBudget: (data: {
    monthlyIncome: number;
    savingsGoal?: number;
    debtPayments?: number;
    regularExpenses?: string[];
    additionalContext?: string;
  }): ApiResponse<any> => api.post('/ai/generate-budget', data),
};

export const importApi = {
  createLog: (data: { type: string; fileName: string; description?: string }): ApiResponse<any> =>
    api.post('/import/create', data),
  parse: (data: {
    fileContent: string;
    fileType: string;
    mappingConfig?: Record<string, any>;
  }): ApiResponse<any> => api.post('/import/parse', data),
  confirm: (data: {
    importId: string;
    transactions: any[];
    defaultAccountId?: string;
    autoCategorize?: boolean;
  }): ApiResponse<any> => api.post('/import/confirm', data),
  getHistory: (): ApiResponse<any[]> => api.get('/import/history'),
};

export const emailApi = {
  getConnections: (): ApiResponse<any[]> => api.get('/email/connections'),
  getGmailAuthUrl: (): ApiResponse<{ url: string }> => api.get('/email/gmail/auth-url'),
  handleGmailCallback: (code: string): ApiResponse<any> =>
    api.post('/email/gmail/callback', { code }),
  connect: (data: any): ApiResponse<any> => api.post('/email/connect', data),
  disconnect: (id: string): ApiResponse<void> => api.delete(`/email/connections/${id}`),
  sync: (connectionId?: string): ApiResponse<any> =>
    api.post('/email/sync', connectionId ? { connectionId } : {}),
  syncAll: (): ApiResponse<any> => api.post('/email/sync', {}), // Sync all connections
  getPreferences: (): ApiResponse<any> => api.get('/email/preferences'),
  updatePreferences: (data: any): ApiResponse<any> => api.patch('/email/preferences', data),
};

export const chatApi = {
  // Conversation Management
  createConversation: (data?: {
    title?: string;
    metadata?: Record<string, any>;
  }): ApiResponse<any> => api.post('/chat/conversations', data || {}),
  getConversations: (params?: {
    limit?: number;
    offset?: number;
    includeArchived?: boolean;
  }): ApiResponse<any[]> => api.get('/chat/conversations', { params }),
  getConversation: (conversationId: string): ApiResponse<any> =>
    api.get(`/chat/conversations/${conversationId}`),
  updateConversation: (
    conversationId: string,
    data: { title?: string; isArchived?: boolean; metadata?: Record<string, any> },
  ): ApiResponse<any> => api.patch(`/chat/conversations/${conversationId}`, data),
  deleteConversation: (conversationId: string): ApiResponse<void> =>
    api.delete(`/chat/conversations/${conversationId}`),
  getConversationMessages: (
    conversationId: string,
    params?: { limit?: number; offset?: number },
  ): ApiResponse<any[]> => api.get(`/chat/conversations/${conversationId}/messages`, { params }),

  // Messaging
  sendMessage: (data: any): ApiResponse<any> => api.post('/chat/message', data),

  // Legacy endpoints (kept for compatibility)
  getHistory: (conversationId: string): ApiResponse<any[]> =>
    api.get(`/chat/conversations/${conversationId}/history`),
  clearHistory: (conversationId: string): ApiResponse<void> =>
    api.delete(`/chat/conversations/${conversationId}/clear`),

  executeCommand: (data: any): ApiResponse<any> => api.post('/chat/command', data),
  getSuggestions: (): ApiResponse<Suggestion[]> => api.get('/chat/suggestions'),
  uploadDocument: (
    file: File,
    conversationId?: string,
    accountId?: string,
    provider?: string,
  ): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    if (conversationId) formData.append('conversationId', conversationId);
    if (accountId) formData.append('accountId', accountId);
    if (provider) formData.append('provider', provider);

    return api.post('/chat/upload-document', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  confirmDocument: (data: {
    requestId: string;
    responseId?: string;
    accountId: string;
    conversationId?: string;
    extractedData?: Record<string, any>;
  }): ApiResponse<any> => api.post('/chat/confirm-document', data),
};

export const documentProcessingApi = {
  uploadDocument: (file: File, provider?: string): ApiResponse<any> => {
    const formData = new FormData();
    formData.append('file', file);
    if (provider) formData.append('provider', provider);

    return api.post('/document-processing/process', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  reprocessDocument: (requestId: string, newProvider: string): ApiResponse<any> =>
    api.post(`/document-processing/${requestId}/reprocess`, { provider: newProvider }),
  saveEditedData: (responseId: string, editedData: any): ApiResponse<any> =>
    api.patch(`/document-processing/response/${responseId}/edit`, { editedData }),
  getRetryHistory: (requestId: string): ApiResponse<any[]> =>
    api.get(`/document-processing/${requestId}/retry-history`),
  mergeResults: (responseIds: string[]): ApiResponse<any> =>
    api.post('/document-processing/merge', { responseIds }),
  getHistory: (limit?: number, offset?: number): ApiResponse<any[]> =>
    api.get('/document-processing/history', { params: { limit, offset } }),
  getRequest: (requestId: string): ApiResponse<any> => api.get(`/document-processing/${requestId}`),
};

export const adminApi = {
  getUsers: (params?: any): ApiResponse<{ users: any[]; pages: number }> =>
    api.get('/admin/users', { params }) as any,
  getUser: (id: string): ApiResponse<any> => api.get(`/admin/users/${id}`),
  updateUser: (id: string, data: any): ApiResponse<any> => api.patch(`/admin/users/${id}`, data),
  updateUserRole: (id: string, role: string): ApiResponse<any> =>
    api.patch(`/admin/users/${id}/role`, { role }),
  updateUserSubscription: (
    id: string,
    tier: string,
    featureOverrides?: Record<string, boolean>,
  ): ApiResponse<any> => api.patch(`/admin/users/${id}/subscription`, { tier, featureOverrides }),
  suspendUser: (id: string, suspended: boolean): ApiResponse<any> =>
    api.post(`/admin/users/${id}/suspend`, { suspended }),
  getSystemStats: (days?: number): ApiResponse<any> =>
    api.get('/admin/stats', { params: { days } }),
  getActivityLogs: (params?: any): ApiResponse<any[]> =>
    api.get('/admin/activity-logs', { params }),
  getPerformanceMetrics: (): ApiResponse<any> => api.get('/admin/performance'),
  getSystemSettings: (): ApiResponse<any> => api.get('/admin/system-settings'),
  updateSystemSettings: (settings: any): ApiResponse<any> =>
    api.patch('/admin/system-settings', settings),
};

export const gdprApi = {
  exportData: (): ApiResponse<any> => api.get('/gdpr/export'),
  deleteAccount: (password: string, reason?: string): ApiResponse<void> =>
    api.delete('/gdpr/delete-account', { data: { password, reason } }),
};

export const exportApi = {
  // Email-based export (new centralized method)
  requestEmailExport: (data: {
    entities: string[];
    format: string;
    includeFilters?: boolean;
  }): ApiResponse<any> => api.post('/export/email', data),

  // Transaction exports (legacy - kept for backward compatibility)
  exportTransactionsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/csv', filters, { responseType: 'blob' }),
  exportTransactionsExcel: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/excel', filters, { responseType: 'blob' }),
  exportTransactionsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/transactions/pdf', filters, { responseType: 'blob' }),

  // Budget exports (legacy)
  exportBudgetsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/csv', filters, { responseType: 'blob' }),
  exportBudgetsExcel: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/excel', filters, { responseType: 'blob' }),
  exportBudgetsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/budgets/pdf', filters, { responseType: 'blob' }),

  // Analytics exports
  exportAnalyticsCSV: (filters: any): ApiResponse<Blob> =>
    api.post('/export/analytics/csv', filters, { responseType: 'blob' }),
  exportAnalyticsPDF: (filters: any): ApiResponse<Blob> =>
    api.post('/export/analytics/pdf', filters, { responseType: 'blob' }),

  // Account exports
  exportAccountsCSV: (): ApiResponse<Blob> =>
    api.post('/export/accounts/csv', {}, { responseType: 'blob' }),
  exportAccountsPDF: (): ApiResponse<Blob> =>
    api.post('/export/accounts/pdf', {}, { responseType: 'blob' }),
};

export const auditApi = {
  getAll: (filters?: any): ApiResponse<AuditLogResponse> => api.get('/audit', { params: filters }),
  getEntityLogs: (entity: string, entityId: string): ApiResponse<any[]> =>
    api.get(`/audit/entity/${entity}/${entityId}`),
  getTransactionHistory: (transactionId: string): ApiResponse<any[]> =>
    api.get(`/audit/transaction/${transactionId}/history`),
  getUserActivity: (dateRange?: { startDate?: string; endDate?: string }): ApiResponse<any[]> =>
    api.get('/audit/activity', { params: dateRange }),
  getStatistics: (): ApiResponse<any> => api.get('/audit/statistics'),
};

export const insightsApi = {
  getAll: (options?: any): ApiResponse<InsightsResponse> =>
    api.get('/insights', { params: options }),
  getSpending: (options?: any): ApiResponse<any> =>
    api.get('/insights/spending', { params: options }),
  getBudget: (): ApiResponse<any> => api.get('/insights/budget'),
  getSavings: (options?: any): ApiResponse<any> =>
    api.get('/insights/savings', { params: options }),
  getAnomalies: (options?: any): ApiResponse<any> =>
    api.get('/insights/anomalies', { params: options }),
  getTrends: (): ApiResponse<any> => api.get('/insights/trends'),
  getHealth: (): ApiResponse<FinancialHealth> => api.get('/insights/health'),
  getPredictions: (): ApiResponse<any> => api.get('/insights/predictions'),
  generate: (options?: any): ApiResponse<any> => api.post('/insights/generate', options),
};

export const reportsApi = {
  // Report CRUD operations
  getReports: (query?: any): ApiResponse<ReportsResponse> => api.get('/reports', { params: query }),
  getReport: (id: string): ApiResponse<Report> => api.get(`/reports/${id}`),
  createReport: (data: any): ApiResponse<Report> => api.post('/reports', data),
  updateReport: (id: string, data: any): ApiResponse<Report> => api.put(`/reports/${id}`, data),
  deleteReport: (id: string): ApiResponse<void> => api.delete(`/reports/${id}`),
  duplicateReport: (id: string): ApiResponse<Report> => api.post(`/reports/${id}/duplicate`),
  toggleFavorite: (id: string): ApiResponse<Report> => api.post(`/reports/${id}/favorite`),

  // Report generation
  generateReport: (id: string, data: any): ApiResponse<any> =>
    api.post(`/reports/${id}/generate`, data),
  previewReport: (id: string): ApiResponse<ReportData> => api.get(`/reports/${id}/preview`),

  // Generated reports
  getGeneratedReports: (reportId: string): ApiResponse<GeneratedReport[]> =>
    api.get(`/reports/${reportId}/generated`),
  getGeneratedReport: (id: string): ApiResponse<GeneratedReport> =>
    api.get(`/reports/generated/${id}`),
  downloadGeneratedReport: (id: string): ApiResponse<Blob> =>
    api.get(`/reports/generated/${id}/download`, { responseType: 'blob' }),
  deleteGeneratedReport: (id: string): ApiResponse<void> => api.delete(`/reports/generated/${id}`),

  // Templates
  getTemplates: (): ApiResponse<ReportTemplate[]> => api.get('/reports/templates'),
  getTemplate: (type: string): ApiResponse<ReportTemplate> => api.get(`/reports/templates/${type}`),
  createFromTemplate: (type: string, name?: string): ApiResponse<Report> =>
    api.post(`/reports/templates/${type}`, { name }),

  // Bank Statement Processing
  processStatement: (formData: FormData): ApiResponse<any> =>
    api.post('/document-processing/process-statement', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  findMatchingAccount: (data: {
    accountNumber?: string;
    bankName?: string;
    keywords?: string[];
  }): ApiResponse<any> => api.post('/document-processing/find-matching-account', data),

  // Training Data (Admin)
  exportTrainingData: (params?: any): ApiResponse<any> =>
    api.get('/training-data/export', { params }),
  getTrainingDataStatistics: (): ApiResponse<any> => api.get('/training-data/statistics'),
};

export const balanceSnapshotsApi = {
  getMonthlyMatrix: (year: number, month: number): ApiResponse<any> =>
    api.get('/balance-snapshots/monthly', { params: { year, month } }),
  upsertSnapshot: (data: {
    accountId: string;
    date: string;
    balance: number;
    notes?: string;
  }): ApiResponse<any> => api.put('/balance-snapshots', data),
  bulkUpsert: (
    snapshots: Array<{
      accountId: string;
      date: string;
      balance: number;
      notes?: string;
    }>,
  ): ApiResponse<any> => api.post('/balance-snapshots/bulk-upsert', { snapshots }),
  calculateFromTransactions: (year: number, month: number): ApiResponse<any> =>
    api.post('/balance-snapshots/calculate', { year, month }),
};

// Alias for backwards compatibility
export const apiClient = api;

export default api;
