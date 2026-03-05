import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../api';
import useStore from '../store';

export function useTransactions(params?: Record<string, any>) {
  const setTransactions = useStore((s) => s.setTransactions);
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: async () => {
      const data = await api.getTransactions(params);
      setTransactions(data);
      return data;
    },
  });
}

export function useTransaction(id: string) {
  return useQuery({
    queryKey: ['transaction', id],
    queryFn: () => api.getTransaction(id),
    enabled: !!id,
  });
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  const addTransaction = useStore((s) => s.addTransaction);
  return useMutation({
    mutationFn: (transaction: any) => api.createTransaction(transaction),
    onSuccess: (data) => {
      addTransaction(data);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useUpdateTransaction() {
  const queryClient = useQueryClient();
  const updateTransaction = useStore((s) => s.updateTransaction);
  return useMutation({
    mutationFn: ({ id, transaction }: { id: string; transaction: any }) =>
      api.updateTransaction(id, transaction),
    onSuccess: (data) => {
      updateTransaction(data.id, data);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  const removeTransaction = useStore((s) => s.removeTransaction);
  return useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: (_, id) => {
      removeTransaction(id);
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
    },
  });
}

// Accounts
export function useAccounts() {
  const setAccounts = useStore((s) => s.setAccounts);
  return useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const data = await api.getAccounts();
      setAccounts(data);
      return data;
    },
  });
}

export function useAccount(id: string) {
  return useQuery({
    queryKey: ['account', id],
    queryFn: () => api.getAccount(id),
    enabled: !!id,
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  const addAccount = useStore((s) => s.addAccount);
  return useMutation({
    mutationFn: (account: any) => api.createAccount(account),
    onSuccess: (data) => {
      addAccount(data);
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

export function useUpdateAccount() {
  const queryClient = useQueryClient();
  const updateAccount = useStore((s) => s.updateAccount);
  return useMutation({
    mutationFn: ({ id, account }: { id: string; account: any }) =>
      api.updateAccount(id, account),
    onSuccess: (data) => {
      updateAccount(data.id, data);
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const removeAccount = useStore((s) => s.removeAccount);
  return useMutation({
    mutationFn: (id: string) => api.deleteAccount(id),
    onSuccess: (_, id) => {
      removeAccount(id);
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
    },
  });
}

// Budgets
export function useBudgets() {
  const setBudgets = useStore((s) => s.setBudgets);
  return useQuery({
    queryKey: ['budgets'],
    queryFn: async () => {
      const data = await api.getBudgets();
      setBudgets(data);
      return data;
    },
  });
}

export function useBudget(id: string) {
  return useQuery({
    queryKey: ['budget', id],
    queryFn: () => api.getBudget(id),
    enabled: !!id,
  });
}

export function useCreateBudget() {
  const queryClient = useQueryClient();
  const addBudget = useStore((s) => s.addBudget);
  return useMutation({
    mutationFn: (budget: any) => api.createBudget(budget),
    onSuccess: (data) => {
      addBudget(data);
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useUpdateBudget() {
  const queryClient = useQueryClient();
  const updateBudget = useStore((s) => s.updateBudget);
  return useMutation({
    mutationFn: ({ id, budget }: { id: string; budget: any }) =>
      api.updateBudget(id, budget),
    onSuccess: (data) => {
      updateBudget(data.id, data);
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useDeleteBudget() {
  const queryClient = useQueryClient();
  const removeBudget = useStore((s) => s.removeBudget);
  return useMutation({
    mutationFn: (id: string) => api.deleteBudget(id),
    onSuccess: (_, id) => {
      removeBudget(id);
      queryClient.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

// Groups
export function useGroups() {
  const setGroups = useStore((s) => s.setGroups);
  return useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const data = await api.getGroups();
      setGroups(data);
      return data;
    },
  });
}

export function useGroup(id: string) {
  return useQuery({
    queryKey: ['group', id],
    queryFn: () => api.getGroup(id),
    enabled: !!id,
  });
}

export function useCreateGroup() {
  const queryClient = useQueryClient();
  const addGroup = useStore((s) => s.addGroup);
  return useMutation({
    mutationFn: (group: any) => api.createGroup(group),
    onSuccess: (data) => {
      addGroup(data);
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
}

export function useAddGroupExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, expense }: { groupId: string; expense: any }) =>
      api.addGroupExpense(groupId, expense),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
}

export function useSettleExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ groupId, expenseId }: { groupId: string; expenseId: string }) =>
      api.settleExpense(groupId, expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['groups'] });
    },
  });
}

// Lend/Borrow
export function useLendBorrow() {
  const setLendBorrow = useStore((s) => s.setLendBorrow);
  return useQuery({
    queryKey: ['lend-borrow'],
    queryFn: async () => {
      const data = await api.getLendBorrow();
      setLendBorrow(data);
      return data;
    },
  });
}

export function useCreateLendBorrow() {
  const queryClient = useQueryClient();
  const addLendBorrow = useStore((s) => s.addLendBorrow);
  return useMutation({
    mutationFn: (item: any) => api.createLendBorrow(item),
    onSuccess: (data) => {
      addLendBorrow(data);
      queryClient.invalidateQueries({ queryKey: ['lend-borrow'] });
    },
  });
}

export function useMarkAsRepaid() {
  const queryClient = useQueryClient();
  const updateLendBorrow = useStore((s) => s.updateLendBorrow);
  return useMutation({
    mutationFn: (id: string) => api.markAsRepaid(id),
    onSuccess: (data) => {
      updateLendBorrow(data.id, data);
      queryClient.invalidateQueries({ queryKey: ['lend-borrow'] });
    },
  });
}

// Analytics
export function useSpendingBreakdown(params?: Record<string, any>) {
  return useQuery({
    queryKey: ['spending-breakdown', params],
    queryFn: () => api.getSpendingBreakdown(params),
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.getDashboardStats(),
  });
}

// Categories & Tags
export function useCategories() {
  const setCategories = useStore((s) => s.setCategories);
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const data = await api.getCategories();
      setCategories(data);
      return data;
    },
  });
}

export function useTags() {
  const setTags = useStore((s) => s.setTags);
  return useQuery({
    queryKey: ['tags'],
    queryFn: async () => {
      const data = await api.getTags();
      setTags(data);
      return data;
    },
  });
}

// AI
export function useParseMessage() {
  return useMutation({
    mutationFn: (message: string) => api.parseMessage(message),
  });
}

export function useCategorizeTransaction() {
  return useMutation({
    mutationFn: (transaction: any) => api.categorizeTransaction(transaction),
  });
}
