/** `GET /analytics/salary-flow?month=YYYY-MM&accountId=` — where one month's salary went. */

export interface SalaryFlowAccount {
  accountId: string;
  name: string;
  bankName: string | null;
  type: string;
}

/** An account's part of a total (transfers, spending, investing). */
export interface SalaryFlowShare extends SalaryFlowAccount {
  amount: number;
  pct: number;
}

export interface SalaryFlowAmount {
  amount: number;
  /** Share of the salary. */
  pct: number;
}

export interface SalaryFlowCategory {
  categoryId: string | null;
  /** On the "Others" slice: the categories it sums. */
  categoryIds?: string[];
  name: string;
  /** lucide icon name */
  icon: string | null;
  color: string | null;
  amount: number;
  /** Share of total spending. */
  pct: number;
}

/** Spending under one category budget (`budgetId` null = spending no budget covers). */
export interface SalaryFlowBudget {
  budgetId: string | null;
  categoryId: string | null;
  name: string;
  amount: number;
  pct: number;
}

export interface SalaryFlowRow {
  id: string;
  date: string;
  description: string;
  merchantName: string | null;
  account: string;
  category: string | null;
  type: string;
  /** Money in is positive, money out negative. */
  amount: number;
}

interface SalaryFlowBase {
  month: string;
  /** Accounts a salary can land in; the ones that got income this month come first. */
  salaryAccounts: (SalaryFlowAccount & { incomeThisMonth: number })[];
}

/** No account to read a salary from (e.g. a new user). */
export interface SalaryFlowEmpty extends SalaryFlowBase {
  salaryAccount: null;
}

export interface SalaryFlowData extends SalaryFlowBase {
  salaryAccount: SalaryFlowAccount;
  currency: string;
  salaryReceived: number;
  /** The largest income on the salary account that month. */
  salaryCredit: { id: string; date: string; description: string; amount: number } | null;
  transferred: SalaryFlowAmount;
  transfers: SalaryFlowShare[];
  transferDetails: { id: string; date: string; from: string; to: string; amount: number }[];
  spent: SalaryFlowAmount;
  invested: SalaryFlowAmount;
  remaining: SalaryFlowAmount;
  usedFor: { expensesPct: number; investmentsPct: number };
  categories: SalaryFlowCategory[];
  spentByAccount: SalaryFlowShare[];
  spentByBudget: SalaryFlowBudget[];
  investments: SalaryFlowShare[];
  /** Today's balances of the accounts the salary flowed through. */
  recentTransactions: SalaryFlowRow[];
  needsAttention: { count: number; items: SalaryFlowRow[] };
}

export type SalaryFlow = SalaryFlowEmpty | SalaryFlowData;
