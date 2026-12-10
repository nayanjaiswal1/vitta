import { AccountBalancesWidget } from '../components/widgets/AccountBalancesWidget';
import { TopSpendingWidget } from '../components/widgets/TopSpendingWidget';
import { SavingsRateWidget } from '../components/widgets/SavingsRateWidget';
import { FinancialHealthWidget } from '../components/widgets/FinancialHealthWidget';
import { UpcomingBillsWidget } from '../components/widgets/UpcomingBillsWidget';
import { InvestmentPerformanceWidget } from '../components/widgets/InvestmentPerformanceWidget';
import { GoalProgressWidget } from '../components/widgets/GoalProgressWidget';
import { CashFlowWidget } from '../components/widgets/CashFlowWidget';
import { NetWorthTrackerWidget } from '../components/widgets/NetWorthTrackerWidget';
import { StatCards } from '../components/StatCards';
import { RecentTransactionsWidget } from '../components/RecentTransactionsWidget';
import { BudgetProgressWidget } from '../components/BudgetProgressWidget';
import { InvestmentsWidget } from '../components/InvestmentsWidget';
import {
  SalaryAttentionWidget,
  SalaryCreditWidget,
  SalaryExpensesWidget,
  SalaryFlowHeaderWidget,
  SalaryInvestmentsWidget,
  SalaryRecentWidget,
  SalarySentWidget,
  SalaryStatsWidget,
  SalaryTransfersWidget,
  SalaryUsedForWidget,
} from '../../salary-flow/widgets/SalaryFlowWidgets';

export type WidgetSize = 'small' | 'medium' | 'large' | 'full-width';
export type WidgetCategory =
  | 'salary-flow'
  | 'financial'
  | 'budgets'
  | 'analytics'
  | 'goals'
  | 'investments';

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
  component: React.ComponentType,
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
      'salary-header',
      'Salary Flow: Month & Account',
      'Pick the month and the salary account for every Salary Flow widget',
      SalaryFlowHeaderWidget,
      'full-width',
    ),
    salaryWidget(
      'salary-stats',
      'Salary Flow: Summary',
      'Salary received, transferred, spent, invested and remaining',
      SalaryStatsWidget,
      'full-width',
    ),
    salaryWidget(
      'salary-credit',
      'Salary Flow: Salary Credit',
      'The salary received and what is left of it',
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
      'Spending by category or account',
      SalaryExpensesWidget,
      'large',
    ),
    salaryWidget(
      'salary-transfers',
      'Salary Flow: Transfers',
      'Where your salary account moved money to',
      SalaryTransfersWidget,
      'medium',
    ),
    salaryWidget(
      'salary-investments',
      'Salary Flow: Investments',
      'Money moved into investment accounts',
      SalaryInvestmentsWidget,
      'medium',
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

export const widgetRegistry: Record<string, WidgetDefinition> = {
  ...salaryFlowWidgets,
  'total-balance': {
    id: 'total-balance',
    type: 'total-balance',
    name: 'Total Balance',
    description: 'Combined balance across accounts',
    category: 'financial',
    defaultSize: 'medium',
    component: StatCards,
    icon: 'Wallet',
    requiresData: ['accounts'],
  },
  'income-expense': {
    id: 'income-expense',
    type: 'income-expense',
    name: 'Income & Expenses',
    description: 'Income and spending this month',
    category: 'financial',
    defaultSize: 'medium',
    component: StatCards,
    icon: 'DollarSign',
    requiresData: ['stats'],
  },
  'recent-transactions': {
    id: 'recent-transactions',
    type: 'recent-transactions',
    name: 'Recent Transactions',
    description: 'Your latest transactions',
    category: 'financial',
    defaultSize: 'large',
    component: RecentTransactionsWidget,
    icon: 'List',
    requiresData: ['transactions'],
  },
  'spending-by-category': {
    id: 'spending-by-category',
    type: 'spending-by-category',
    name: 'Spending by Category',
    description: 'Spending split by category',
    category: 'analytics',
    defaultSize: 'medium',
    component: TopSpendingWidget,
    icon: 'PieChart',
    requiresData: ['categoryStats'],
  },
  'budget-overview': {
    id: 'budget-overview',
    type: 'budget-overview',
    name: 'Budget Overview',
    description: 'Budgets used and over-limit alerts',
    category: 'budgets',
    defaultSize: 'large',
    component: BudgetProgressWidget,
    icon: 'Target',
    requiresData: ['budgets'],
  },
  'monthly-trend': {
    id: 'monthly-trend',
    type: 'monthly-trend',
    name: 'Monthly Trend',
    description: 'Income vs spending by month',
    category: 'analytics',
    defaultSize: 'full-width',
    component: CashFlowWidget,
    icon: 'TrendingUp',
    requiresData: ['cashFlow'],
  },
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
  'top-spending': {
    id: 'top-spending',
    type: 'top-spending',
    name: 'Top Spending Categories',
    description: 'Where most of your money goes',
    category: 'analytics',
    defaultSize: 'medium',
    component: TopSpendingWidget,
    icon: 'TrendingDown',
    requiresData: ['categoryStats'],
  },
  'savings-rate': {
    id: 'savings-rate',
    type: 'savings-rate',
    name: 'Savings Rate Tracker',
    description: 'Share of income you save',
    category: 'financial',
    defaultSize: 'medium',
    component: SavingsRateWidget,
    icon: 'PiggyBank',
    requiresData: ['stats'],
  },
  'financial-health': {
    id: 'financial-health',
    type: 'financial-health',
    name: 'Financial Health Score',
    description: 'One score for your finances',
    category: 'analytics',
    defaultSize: 'medium',
    component: FinancialHealthWidget,
    icon: 'Activity',
    requiresData: ['healthMetrics'],
  },
  'upcoming-bills': {
    id: 'upcoming-bills',
    type: 'upcoming-bills',
    name: 'Upcoming Bills',
    description: 'Bills due in the next few days',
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
  'goal-progress': {
    id: 'goal-progress',
    type: 'goal-progress',
    name: 'Goal Progress',
    description: 'Progress toward each goal',
    category: 'goals',
    defaultSize: 'medium',
    component: GoalProgressWidget,
    icon: 'Target',
    requiresData: ['goals'],
  },
  'cash-flow': {
    id: 'cash-flow',
    type: 'cash-flow',
    name: 'Cash Flow Chart',
    description: 'Money in and out by month',
    category: 'analytics',
    defaultSize: 'large',
    component: CashFlowWidget,
    icon: 'DollarSign',
    requiresData: ['cashFlow'],
  },
  'net-worth': {
    id: 'net-worth',
    type: 'net-worth',
    name: 'Net Worth Tracker',
    description: 'Net worth over time',
    category: 'analytics',
    defaultSize: 'medium',
    component: NetWorthTrackerWidget,
    icon: 'TrendingUp',
    requiresData: ['netWorth'],
  },
  'investments-summary': {
    id: 'investments-summary',
    type: 'investments-summary',
    name: 'Investments Summary',
    description: 'Holdings at a glance',
    category: 'investments',
    defaultSize: 'medium',
    component: InvestmentsWidget,
    icon: 'TrendingUp',
    requiresData: ['portfolio'],
  },
};

export const getWidgetsByCategory = (category: WidgetCategory) => {
  return Object.values(widgetRegistry).filter((widget) => widget.category === category);
};

export const getAllWidgets = () => {
  return Object.values(widgetRegistry);
};

export const getWidgetDefinition = (type: string) => {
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
