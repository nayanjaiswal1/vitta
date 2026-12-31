import { AccountBalancesWidget } from '../components/widgets/AccountBalancesWidget';
import { UpcomingBillsWidget } from '../components/widgets/UpcomingBillsWidget';
import { InvestmentPerformanceWidget } from '../components/widgets/InvestmentPerformanceWidget';
import { CashFlowWidget } from '../components/widgets/CashFlowWidget';
import { NetWorthTrackerWidget } from '../components/widgets/NetWorthTrackerWidget';
import { BudgetProgressWidget } from '../components/BudgetProgressWidget';
import {
  SalaryAttentionWidget,
  SalaryCreditWidget,
  SalaryExpensesWidget,
  SalaryRecentWidget,
  SalarySentWidget,
  SalaryUsedForWidget,
} from '../../salary-flow/widgets/SalaryFlowWidgets';

export type WidgetSize = 'small' | 'medium' | 'large' | 'full-width';
export type WidgetCategory = 'salary-flow' | 'financial' | 'budgets' | 'analytics' | 'investments';

export interface WidgetDefinition {
  id: string;
  type: string;
  name: string;
  description: string;
  category: WidgetCategory;
  defaultSize: WidgetSize;
  component: React.ComponentType<any>;
  icon: string;
  requiresData?: string[];
  /** Fetches its own data, so the dashboard renders it without props. */
  selfContained?: boolean;
  /** Draws its own panel, so the wrapper adds no card around it. */
  bare?: boolean;
  /** Parts the user can show or hide, saved as `config.sections` (all shown when unset). */
  sections?: ReadonlyArray<{ id: string; label: string }>;
}

const salaryWidget = (
  type: string,
  name: string,
  description: string,
  component: React.ComponentType<any>,
  defaultSize: WidgetSize,
  sections?: WidgetDefinition['sections'],
): WidgetDefinition => ({
  id: type,
  type,
  name,
  description,
  category: 'salary-flow',
  defaultSize,
  component,
  icon: 'Wallet',
  selfContained: true,
  bare: true,
  sections,
});

const salaryFlowWidgets = Object.fromEntries(
  [
    salaryWidget(
      'salary-credit',
      'Salary Flow: Left This Month',
      'What is left of your salary, and the salary received',
      SalaryCreditWidget,
      'medium',
    ),
    salaryWidget(
      'salary-sent',
      'Salary Flow: Transferred to Accounts',
      'Accounts your salary account moved money to',
      SalarySentWidget,
      'medium',
    ),
    salaryWidget(
      'salary-used',
      'Salary Flow: Used For',
      'Spending versus investing out of the salary',
      SalaryUsedForWidget,
      'medium',
    ),
    salaryWidget(
      'salary-expenses',
      'Salary Flow: Expense Breakdown',
      'Spending by category, account or budget',
      SalaryExpensesWidget,
      'large',
    ),
    salaryWidget(
      'salary-recent',
      'Salary Flow: Recent Transactions',
      'Latest activity on the flow accounts',
      SalaryRecentWidget,
      'large',
    ),
    salaryWidget(
      'salary-attention',
      'Salary Flow: Needs Attention',
      'Uncategorised transactions to sort out',
      SalaryAttentionWidget,
      'medium',
    ),
  ].map((w) => [w.type, w]),
);

/** Every widget the dashboard can draw. A saved layout may hold retired types; they are skipped. */
export const widgetRegistry: Record<string, WidgetDefinition> = {
  ...salaryFlowWidgets,
  'account-balances': {
    id: 'account-balances',
    type: 'account-balances',
    name: 'Account Balances',
    description: 'Each account and its balance',
    category: 'financial',
    defaultSize: 'medium',
    component: AccountBalancesWidget,
    icon: 'Wallet',
    requiresData: ['accounts'],
  },
  'upcoming-bills': {
    id: 'upcoming-bills',
    type: 'upcoming-bills',
    name: 'Upcoming Bills',
    description: 'Bills due in the next 30 days',
    category: 'financial',
    defaultSize: 'medium',
    component: UpcomingBillsWidget,
    icon: 'Calendar',
    requiresData: ['bills'],
  },
  'investment-performance': {
    id: 'investment-performance',
    type: 'investment-performance',
    name: 'Investment Performance',
    description: 'Portfolio value and returns',
    category: 'investments',
    defaultSize: 'medium',
    component: InvestmentPerformanceWidget,
    icon: 'TrendingUp',
    requiresData: ['portfolio'],
  },
  // Type name kept so layouts saved when this was called "Goal Progress" still show it.
  'goal-progress': {
    id: 'goal-progress',
    type: 'goal-progress',
    name: 'Budget Progress',
    description: 'What is left in each budget, and which ones are running hot',
    category: 'budgets',
    defaultSize: 'medium',
    component: BudgetProgressWidget,
    icon: 'Target',
    requiresData: ['budgets'],
  },
  'cash-flow': {
    id: 'cash-flow',
    type: 'cash-flow',
    name: 'Cash Flow',
    description: 'Money in and out through the month',
    category: 'analytics',
    defaultSize: 'large',
    component: CashFlowWidget,
    icon: 'IndianRupee',
    requiresData: ['cashFlow'],
  },
  'net-worth': {
    id: 'net-worth',
    type: 'net-worth',
    name: 'Net Worth',
    description: 'Net worth over time',
    category: 'analytics',
    defaultSize: 'medium',
    component: NetWorthTrackerWidget,
    icon: 'TrendingUp',
    requiresData: ['netWorth'],
  },
};

export const getAllWidgets = () => {
  return Object.values(widgetRegistry);
};

// Saved layouts can name any type, so an unknown one is expected here.
export const getWidgetDefinition = (type: string): WidgetDefinition | undefined => {
  return widgetRegistry[type];
};

export const getSizeClass = (size: WidgetSize): string => {
  switch (size) {
    case 'large':
      return 'col-span-1 md:col-span-2';
    case 'full-width':
      return 'col-span-1 md:col-span-2 lg:col-span-3';
    default:
      return 'col-span-1';
  }
};
