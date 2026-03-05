import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Account, Transaction, Budget, Group, LendBorrow, Category, Tag } from '../types';

interface AppState {
  // Auth
  token: string | null;
  setToken: (token: string | null) => void;

  // Accounts
  accounts: Account[];
  setAccounts: (accounts: Account[]) => void;
  addAccount: (account: Account) => void;
  updateAccount: (id: string, account: Partial<Account>) => void;
  removeAccount: (id: string) => void;

  // Transactions
  transactions: Transaction[];
  setTransactions: (transactions: Transaction[]) => void;
  addTransaction: (transaction: Transaction) => void;
  updateTransaction: (id: string, transaction: Partial<Transaction>) => void;
  removeTransaction: (id: string) => void;

  // Budgets
  budgets: Budget[];
  setBudgets: (budgets: Budget[]) => void;
  addBudget: (budget: Budget) => void;
  updateBudget: (id: string, budget: Partial<Budget>) => void;
  removeBudget: (id: string) => void;

  // Groups
  groups: Group[];
  setGroups: (groups: Group[]) => void;
  addGroup: (group: Group) => void;
  updateGroup: (id: string, group: Partial<Group>) => void;

  // Lend/Borrow
  lendBorrow: LendBorrow[];
  setLendBorrow: (items: LendBorrow[]) => void;
  addLendBorrow: (item: LendBorrow) => void;
  updateLendBorrow: (id: string, item: Partial<LendBorrow>) => void;

  // Categories & Tags
  categories: Category[];
  setCategories: (categories: Category[]) => void;
  tags: Tag[];
  setTags: (tags: Tag[]) => void;

  // UI State
  isLoading: boolean;
  setLoading: (loading: boolean) => void;

  // Merchant Mappings (auto-categorization)
  merchantMappings: Record<string, string>;
  setMerchantMapping: (merchant: string, categoryId: string) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      // Auth
      token: null,
      setToken: (token) => set({ token }),

      // Accounts
      accounts: [],
      setAccounts: (accounts) => set({ accounts }),
      addAccount: (account) => set((state) => ({ accounts: [...state.accounts, account] })),
      updateAccount: (id, updated) =>
        set((state) => ({
          accounts: state.accounts.map((a) => (a.id === id ? { ...a, ...updated } : a)),
        })),
      removeAccount: (id) =>
        set((state) => ({ accounts: state.accounts.filter((a) => a.id !== id) })),

      // Transactions
      transactions: [],
      setTransactions: (transactions) => set({ transactions }),
      addTransaction: (transaction) =>
        set((state) => ({ transactions: [transaction, ...state.transactions] })),
      updateTransaction: (id, updated) =>
        set((state) => ({
          transactions: state.transactions.map((t) => (t.id === id ? { ...t, ...updated } : t)),
        })),
      removeTransaction: (id) =>
        set((state) => ({ transactions: state.transactions.filter((t) => t.id !== id) })),

      // Budgets
      budgets: [],
      setBudgets: (budgets) => set({ budgets }),
      addBudget: (budget) => set((state) => ({ budgets: [...state.budgets, budget] })),
      updateBudget: (id, updated) =>
        set((state) => ({
          budgets: state.budgets.map((b) => (b.id === id ? { ...b, ...updated } : b)),
        })),
      removeBudget: (id) => set((state) => ({ budgets: state.budgets.filter((b) => b.id !== id) })),

      // Groups
      groups: [],
      setGroups: (groups) => set({ groups }),
      addGroup: (group) => set((state) => ({ groups: [...state.groups, group] })),
      updateGroup: (id, updated) =>
        set((state) => ({
          groups: state.groups.map((g) => (g.id === id ? { ...g, ...updated } : g)),
        })),

      // Lend/Borrow
      lendBorrow: [],
      setLendBorrow: (items) => set({ lendBorrow: items }),
      addLendBorrow: (item) => set((state) => ({ lendBorrow: [...state.lendBorrow, item] })),
      updateLendBorrow: (id, updated) =>
        set((state) => ({
          lendBorrow: state.lendBorrow.map((l) => (l.id === id ? { ...l, ...updated } : l)),
        })),

      // Categories & Tags
      categories: [],
      setCategories: (categories) => set({ categories }),
      tags: [],
      setTags: (tags) => set({ tags }),

      // UI State
      isLoading: false,
      setLoading: (loading) => set({ isLoading: loading }),

      // Merchant Mappings
      merchantMappings: {},
      setMerchantMapping: (merchant, categoryId) =>
        set((state) => ({
          merchantMappings: { ...state.merchantMappings, [merchant.toLowerCase()]: categoryId },
        })),
    }),
    {
      name: 'fms-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        token: state.token,
        merchantMappings: state.merchantMappings,
        accounts: state.accounts,
      }),
    }
  )
);

export default useStore;
