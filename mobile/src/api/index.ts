import axios, { AxiosInstance, AxiosError } from 'axios';
import Constants from 'expo-constants';

const BASE_URL =
  (Constants.expoConfig?.extra?.apiUrl as string) ||
  (Constants.manifest as any)?.extra?.apiUrl ||
  'http://10.0.2.2:3000/api'; // Android emulator → host machine; change for real device

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        console.error('API Error:', error.message);
        return Promise.reject(error);
      }
    );
  }

  setAuthToken(token: string) {
    this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  }

  clearAuthToken() {
    delete this.client.defaults.headers.common['Authorization'];
  }

  // Transactions
  async getTransactions(params?: Record<string, any>) {
    const { data } = await this.client.get('/transactions', { params });
    return data;
  }

  async getTransaction(id: string) {
    const { data } = await this.client.get(`/transactions/${id}`);
    return data;
  }

  async createTransaction(transaction: any) {
    const { data } = await this.client.post('/transactions', transaction);
    return data;
  }

  async updateTransaction(id: string, transaction: any) {
    const { data } = await this.client.patch(`/transactions/${id}`, transaction);
    return data;
  }

  async deleteTransaction(id: string) {
    const { data } = await this.client.delete(`/transactions/${id}`);
    return data;
  }

  // Accounts
  async getAccounts() {
    const { data } = await this.client.get('/accounts');
    return data;
  }

  async getAccount(id: string) {
    const { data } = await this.client.get(`/accounts/${id}`);
    return data;
  }

  async createAccount(account: any) {
    const { data } = await this.client.post('/accounts', account);
    return data;
  }

  async updateAccount(id: string, account: any) {
    const { data } = await this.client.patch(`/accounts/${id}`, account);
    return data;
  }

  async deleteAccount(id: string) {
    const { data } = await this.client.delete(`/accounts/${id}`);
    return data;
  }

  // Budgets
  async getBudgets() {
    const { data } = await this.client.get('/budgets');
    return data;
  }

  async getBudget(id: string) {
    const { data } = await this.client.get(`/budgets/${id}`);
    return data;
  }

  async createBudget(budget: any) {
    const { data } = await this.client.post('/budgets', budget);
    return data;
  }

  async updateBudget(id: string, budget: any) {
    const { data } = await this.client.patch(`/budgets/${id}`, budget);
    return data;
  }

  async deleteBudget(id: string) {
    const { data } = await this.client.delete(`/budgets/${id}`);
    return data;
  }

  // Groups / Shared Expenses
  async getGroups() {
    const { data } = await this.client.get('/groups');
    return data;
  }

  async getGroup(id: string) {
    const { data } = await this.client.get(`/groups/${id}`);
    return data;
  }

  async createGroup(group: any) {
    const { data } = await this.client.post('/groups', group);
    return data;
  }

  async addGroupExpense(groupId: string, expense: any) {
    const { data } = await this.client.post(`/groups/${groupId}/expenses`, expense);
    return data;
  }

  async settleExpense(groupId: string, expenseId: string) {
    const { data } = await this.client.post(`/groups/${groupId}/expenses/${expenseId}/settle`);
    return data;
  }

  // Lend/Borrow
  async getLendBorrow() {
    const { data } = await this.client.get('/lend-borrow');
    return data;
  }

  async createLendBorrow(item: any) {
    const { data } = await this.client.post('/lend-borrow', item);
    return data;
  }

  async updateLendBorrow(id: string, item: any) {
    const { data } = await this.client.patch(`/lend-borrow/${id}`, item);
    return data;
  }

  async markAsRepaid(id: string) {
    const { data } = await this.client.post(`/lend-borrow/${id}/repay`);
    return data;
  }

  // Analytics
  async getSpendingBreakdown(params?: Record<string, any>) {
    const { data } = await this.client.get('/analytics/spending-breakdown', { params });
    return data;
  }

  async getDashboardStats() {
    const { data } = await this.client.get('/dashboard');
    return data;
  }

  // AI Features
  async parseMessage(message: string) {
    const { data } = await this.client.post('/ai/parse-message', { message });
    return data;
  }

  async categorizeTransaction(transaction: any) {
    const { data } = await this.client.post('/ai/categorize', transaction);
    return data;
  }

  // Auth
  async login(email: string, password: string) {
    const { data } = await this.client.post('/auth/login', { email, password });
    return data;
  }

  async register(name: string, email: string, password: string) {
    const { data } = await this.client.post('/auth/register', { name, email, password });
    return data;
  }

  // Categories
  async getCategories() {
    const { data } = await this.client.get('/categories');
    return data;
  }

  // Tags
  async getTags() {
    const { data } = await this.client.get('/tags');
    return data;
  }
}

export const api = new ApiClient();
export default api;
