import { lazy } from 'react';
import { RouteObject, Navigate } from 'react-router-dom';
import { FeatureGate } from '@/components/feature-gate';
import { FeatureFlag } from '@/types/settings.types';
import { RedirectWithParams } from '@/components/RedirectWithParams';

// Lazy load pages
const DashboardPage = lazy(() => import('@features/dashboard/pages/DashboardPage'));
const TransactionsPage = lazy(() => import('@features/transactions/pages/TransactionsPage'));
const DuplicatesPage = lazy(() => import('@features/transactions/pages/DuplicatesPage'));
const AiSyncPage = lazy(() => import('@features/statement-sync/pages/AiSyncPage'));
const AccountsPage = lazy(() => import('@features/accounts/pages/AccountsPage'));
const AccountDetailPage = lazy(() => import('@features/accounts/pages/AccountDetailPage'));
const PurchasesPage = lazy(() => import('@features/purchases/pages/PurchasesPage'));
const BudgetsPage = lazy(() => import('@features/budgets/pages/BudgetsPage'));
const CreateBudgetPage = lazy(() => import('@features/budgets/pages/CreateBudgetPage'));
const AIBudgetWizardPage = lazy(() => import('@features/budgets/pages/AIBudgetWizardPage'));
const PaydayPlannerPage = lazy(() => import('@features/budgets/pages/PaydayPlannerPage'));
const BudgetMonthDetailsPage = lazy(() => import('@features/budgets/pages/BudgetMonthDetailsPage'));
const GroupsPage = lazy(() => import('@features/groups/pages/GroupsPage'));
const GroupDetailPage = lazy(() => import('@features/groups/pages/GroupDetailPage'));
const SharedExpensesPage = lazy(() => import('@features/shared-expenses'));
const InvestmentsPage = lazy(() => import('@features/investments/pages/InvestmentsPage'));
const SharedFinancePage = lazy(() => import('@features/shared-finance/pages/SharedFinancePage'));
const CombinedAnalyticsPage = lazy(() => import('@features/analytics/pages/CombinedAnalyticsPage'));
const AIPage = lazy(() => import('@features/ai/pages/AIPage'));
const ImportPage = lazy(() => import('@features/import/pages/ImportPage'));
const EmailPage = lazy(() => import('@features/email/pages/EmailPage'));
const EmailCallbackPage = lazy(() => import('@features/email/pages/EmailCallbackPage'));
const EmailMessagesPage = lazy(() => import('@features/email/pages/EmailMessagesPage'));
const EmailDetailPage = lazy(() => import('@features/email/pages/EmailDetailPage'));
const AIConfigPage = lazy(() => import('@features/settings/pages/AIConfigPage'));
const SplitwiseCallbackPage = lazy(() => import('@features/settings/pages/SplitwiseCallbackPage'));
// NotificationsPage removed - using floating notification bell instead
const SettingsPage = lazy(() => import('@features/settings/pages/SettingsPage'));
const ActivityLogPage = lazy(() => import('@features/audit/pages/ActivityLogPage'));
const BalanceTrackerPage = lazy(() => import('@features/balance-tracker/pages/BalanceTrackerPage'));
const JobsPage = lazy(() => import('@features/admin/pages/JobsPage'));
const SuperAdminPage = lazy(() => import('@features/admin/pages/SuperAdminPage'));
const McpConsentPage = lazy(() => import('@features/mcp/pages/McpConsentPage'));

// Settings tab components
const AppearanceTab = lazy(() => import('@features/settings/components/AppearanceTab'));
const CategoriesTab = lazy(() => import('@features/settings/components/CategoriesTab'));
const TagsTab = lazy(() => import('@features/settings/components/TagsTab'));
const RemindersTab = lazy(() => import('@features/settings/components/RemindersTab'));
const EmailTab = lazy(() => import('@features/settings/components/EmailTab'));
const SecurityTab = lazy(() => import('@features/settings/components/SecurityTab'));
const PrivacyTab = lazy(() => import('@features/settings/components/PrivacyTab'));
const ApiTokensTab = lazy(() => import('@features/settings/components/ApiTokensTab'));

/**
 * Protected route configuration
 * These routes require authentication
 */
export const protectedRoutes: RouteObject[] = [
  {
    path: '/',
    element: <DashboardPage />,
  },
  {
    path: '/salary-flow',
    element: <Navigate to="/" replace />,
  },
  {
    path: '/ledger',
    element: <Navigate to="/transactions" replace />,
  },
  {
    path: '/transactions',
    element: <TransactionsPage />,
  },
  {
    path: '/transactions/new',
    element: <TransactionsPage />,
  },
  {
    path: '/transactions/edit/:id',
    element: <TransactionsPage />,
  },
  {
    path: '/transactions/duplicates',
    element: <DuplicatesPage />,
  },
  {
    path: '/transactions/ai-sync',
    element: <AiSyncPage />,
  },
  {
    path: '/accounts',
    element: <AccountsPage />,
  },
  {
    path: '/accounts/new',
    element: <AccountsPage />,
  },
  {
    path: '/accounts/edit/:id',
    element: <AccountsPage />,
  },
  {
    path: '/accounts/:id',
    element: <AccountDetailPage />,
  },
  {
    path: '/accounts/:id/statements',
    element: <AccountDetailPage />,
  },
  {
    path: '/purchases',
    element: <PurchasesPage />,
  },
  {
    // Old name; keeps bookmarks working.
    path: '/buy-again',
    element: <Navigate to="/purchases" replace />,
  },
  {
    path: '/budgets',
    element: <BudgetsPage />,
  },
  {
    path: '/budgets/new',
    element: <CreateBudgetPage />,
  },
  {
    path: '/budgets/edit/:id',
    element: <BudgetsPage />,
  },
  {
    path: '/budgets/ai-wizard',
    element: <AIBudgetWizardPage />,
  },
  {
    path: '/budgets/payday-planner',
    element: <PaydayPlannerPage />,
  },
  {
    path: '/budgets/:year/:month',
    element: <BudgetMonthDetailsPage />,
  },
  {
    path: '/shared-finance',
    element: (
      <FeatureGate feature={FeatureFlag.GROUPS}>
        <SharedFinancePage />
      </FeatureGate>
    ),
  },
  {
    path: '/shared-finance/groups',
    element: (
      <FeatureGate feature={FeatureFlag.GROUPS}>
        <SharedFinancePage />
      </FeatureGate>
    ),
  },
  {
    path: '/shared-finance/groups/new',
    element: (
      <FeatureGate feature={FeatureFlag.GROUPS}>
        <GroupsPage />
      </FeatureGate>
    ),
  },
  {
    path: '/shared-finance/groups/:id',
    element: (
      <FeatureGate feature={FeatureFlag.GROUPS}>
        <GroupDetailPage />
      </FeatureGate>
    ),
  },
  {
    path: '/shared-expenses',
    element: <SharedExpensesPage />,
  },
  {
    path: '/shared-expenses/:id',
    element: <SharedExpensesPage />,
  },
  {
    path: '/investments',
    element: (
      <FeatureGate feature={FeatureFlag.INVESTMENTS}>
        <InvestmentsPage />
      </FeatureGate>
    ),
  },
  {
    path: '/investments/new',
    element: (
      <FeatureGate feature={FeatureFlag.INVESTMENTS}>
        <InvestmentsPage />
      </FeatureGate>
    ),
  },
  {
    path: '/investments/edit/:id',
    element: (
      <FeatureGate feature={FeatureFlag.INVESTMENTS}>
        <InvestmentsPage />
      </FeatureGate>
    ),
  },
  // Backward compatibility redirects for old URLs
  {
    path: '/groups',
    element: <Navigate to="/shared-finance/groups" replace />,
  },
  {
    path: '/groups/new',
    element: <Navigate to="/shared-finance/groups/new" replace />,
  },
  {
    path: '/groups/:id',
    element: <RedirectWithParams to="/shared-finance/groups/:id" />,
  },
  {
    path: '/lend-borrow/*',
    element: <Navigate to="/shared-finance/groups" replace />,
  },
  {
    path: '/shared-finance/lend-borrow/*',
    element: <Navigate to="/shared-finance/groups" replace />,
  },
  {
    path: '/balance-tracker',
    element: <BalanceTrackerPage />,
  },
  {
    path: '/analytics',
    element: (
      <FeatureGate feature={FeatureFlag.ADVANCED_ANALYTICS}>
        <CombinedAnalyticsPage />
      </FeatureGate>
    ),
  },
  {
    path: '/ai',
    element: (
      <FeatureGate feature={FeatureFlag.AI_ASSISTANT}>
        <AIPage />
      </FeatureGate>
    ),
  },
  {
    path: '/data-quality',
    element: <Navigate to="/analytics" replace />,
  },
  {
    path: '/import',
    element: (
      <FeatureGate feature={FeatureFlag.BULK_IMPORT}>
        <ImportPage />
      </FeatureGate>
    ),
  },
  {
    path: '/email',
    element: (
      <FeatureGate feature={FeatureFlag.BANK_IMPORT}>
        <EmailPage />
      </FeatureGate>
    ),
  },
  {
    path: '/mcp/consent',
    element: <McpConsentPage />,
  },
  {
    path: '/email/callback',
    element: (
      <FeatureGate feature={FeatureFlag.BANK_IMPORT}>
        <EmailCallbackPage />
      </FeatureGate>
    ),
  },
  {
    path: '/splitwise/callback',
    element: <SplitwiseCallbackPage />,
  },
  {
    path: '/email/messages',
    element: (
      <FeatureGate feature={FeatureFlag.BANK_IMPORT}>
        <EmailMessagesPage />
      </FeatureGate>
    ),
  },
  {
    path: '/email/messages/:emailId',
    element: (
      <FeatureGate feature={FeatureFlag.BANK_IMPORT}>
        <EmailDetailPage />
      </FeatureGate>
    ),
  },
  {
    path: '/settings/ai-config',
    element: <AIConfigPage />,
  },
  // Notifications route removed - using floating notification bell instead
  {
    path: '/activity-log',
    element: <ActivityLogPage />,
  },
  {
    path: '/admin/super',
    element: <SuperAdminPage />,
  },
  {
    path: '/admin/jobs',
    element: <JobsPage />,
  },

  {
    path: '/categories/:id',
    element: <RedirectWithParams to="/transactions?categoryId=:id" />,
  },
  {
    path: '/tags/:id',
    element: <RedirectWithParams to="/transactions?tagId=:id" />,
  },
  // Test autocomplete route removed - component doesn't exist
  {
    path: '/settings',
    element: <SettingsPage />,
    children: [
      {
        index: true,
        element: <Navigate to="/settings/appearance" replace />,
      },
      {
        path: 'appearance',
        element: <AppearanceTab />,
      },
      {
        path: 'categories',
        element: <CategoriesTab />,
      },
      {
        path: 'tags',
        element: <TagsTab />,
      },
      {
        path: 'reminders',
        element: <RemindersTab />,
      },
      {
        path: 'email',
        element: <EmailTab />,
      },
      {
        path: 'security',
        element: <SecurityTab />,
      },
      {
        path: 'data',
        element: <PrivacyTab />,
      },
      // Old tab URLs, folded into Security / Export & privacy
      { path: 'sessions', element: <Navigate to="/settings/security" replace /> },
      { path: 'export', element: <Navigate to="/settings/data" replace /> },
      { path: 'privacy', element: <Navigate to="/settings/data" replace /> },
      {
        path: 'api-tokens',
        element: <ApiTokensTab />,
      },
    ],
  },
];

/**
 * Public route configuration
 * These routes are accessible without authentication
 */
export const publicRoutes: RouteObject[] = [];
