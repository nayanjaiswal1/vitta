import axios, { AxiosInstance, AxiosError } from 'axios';
import Constants from 'expo-constants';

const BASE_URL =
  (Constants.expoConfig?.extra?.apiUrl as string) ||
  (Constants.manifest as any)?.extra?.apiUrl ||
  'http://10.0.2.2:3000/api'; // Android emulator → host machine; change for real device

class ApiClient {
  private client: any;

  constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    this.client.interceptors.response.use(
      (response: any) => {
        const responseData = response.data;
        if (
          responseData &&
          typeof responseData === 'object' &&
          'success' in responseData &&
          'data' in responseData
        ) {
          return responseData.data;
        }
        return responseData;
      },
      (error: AxiosError) => {
        console.error('API Error:', error.message);
        return Promise.reject(error);
      },
    );
  }

  setAuthToken(token: string) {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  clearAuthToken() {
    delete this.client.defaults.headers.common['Authorization'];
  }

  async getProfile() {
    return this.client.get('/auth/profile');
  }

  async getCurrentUser() {
    return this.client.get('/auth/me');
  }

  // Transactions
  async getTransactions(params?: Record<string, any>) {
    return this.client.get('/transactions', { params });
  }

  async getTransaction(id: string) {
    return this.client.get(`/transactions/${id}`);
  }

  async createTransaction(transaction: any) {
    return this.client.post('/transactions', transaction);
  }

  async updateTransaction(id: string, transaction: any) {
    return this.client.patch(`/transactions/${id}`, transaction);
  }

  async recordTransactionSettlement(
    id: string,
    settlement: {
      fromParticipantId: string;
      toParticipantId: string;
      amount: number;
      note?: string;
      recordedAt?: string;
    },
  ) {
    return this.client.post(`/transactions/${id}/settlements`, settlement);
  }

  async deleteTransaction(id: string) {
    return this.client.delete(`/transactions/${id}`);
  }

  // Accounts
  async getAccounts() {
    return this.client.get('/accounts');
  }

  async getAccount(id: string) {
    return this.client.get(`/accounts/${id}`);
  }

  async createAccount(account: any) {
    return this.client.post('/accounts', account);
  }

  async updateAccount(id: string, account: any) {
    return this.client.patch(`/accounts/${id}`, account);
  }

  async deleteAccount(id: string) {
    return this.client.delete(`/accounts/${id}`);
  }

  // Budgets
  async getBudgets() {
    return this.client.get('/budgets');
  }

  async getBudget(id: string) {
    return this.client.get(`/budgets/${id}`);
  }

  async createBudget(budget: any) {
    return this.client.post('/budgets', budget);
  }

  async updateBudget(id: string, budget: any) {
    return this.client.patch(`/budgets/${id}`, budget);
  }

  async deleteBudget(id: string) {
    return this.client.delete(`/budgets/${id}`);
  }

  // Groups / Shared Expenses
  async getGroups() {
    return this.client.get('/groups');
  }

  async getGroup(id: string) {
    return this.client.get(`/groups/${id}`);
  }

  async createGroup(group: any) {
    return this.client.post('/groups', group);
  }

  async addGroupExpense(groupId: string, expense: any) {
    return this.client.post(`/groups/${groupId}/expenses`, expense);
  }

  async settleExpense(groupId: string, expenseId: string) {
    return this.client.post(`/groups/${groupId}/expenses/${expenseId}/settle`);
  }

  // Lend/Borrow
  async getLendBorrow() {
    return this.client.get('/lend-borrow');
  }

  async createLendBorrow(item: any) {
    return this.client.post('/lend-borrow', item);
  }

  async updateLendBorrow(id: string, item: any) {
    return this.client.patch(`/lend-borrow/${id}`, item);
  }

  async markAsRepaid(id: string) {
    return this.client.post(`/lend-borrow/${id}/repay`);
  }

  // Analytics
  async getSpendingBreakdown(params?: Record<string, any>) {
    return this.client.get('/analytics/spending-breakdown', { params });
  }

  async getDashboardStats() {
    return this.client.get('/dashboard');
  }

  // AI Features
  async parseMessage(message: string) {
    return this.client.post('/ai/parse-message', { message });
  }

  async categorizeTransaction(transaction: any) {
    return this.client.post('/ai/categorize', transaction);
  }

  // Auth
  async login(email: string, password: string) {
    return this.client.post('/auth/login', { email, password });
  }

  async register(name: string, email: string, password: string) {
    return this.client.post('/auth/register', { name, email, password });
  }

  // Categories
  async getCategories() {
    return this.client.get('/categories');
  }

  // Tags
  async getTags() {
    return this.client.get('/tags');
  }

  async createConversation(data?: Record<string, any>) {
    return this.client.post('/chat/conversations', data || {});
  }

  async sendChatMessage(data: { message: string; conversationId?: string }) {
    return this.client.post('/chat/message', data);
  }

  async getChatMessages(conversationId: string, params?: Record<string, any>) {
    return this.client.get(`/chat/conversations/${conversationId}/messages`, { params });
  }
}

export const api = new ApiClient();
export default api;
