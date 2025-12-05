import { useLocation } from 'react-router-dom';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/transactions': 'Transactions',
  '/transactions/new': 'New Transaction',
  '/transactions/duplicates': 'Duplicate Transactions',
  '/accounts': 'Accounts',
  '/accounts/new': 'New Account',
  '/reconciliation': 'Reconciliation',
  '/budgets': 'Budgets',
  '/budgets/new': 'Create Budget',
  '/groups': 'Groups',
  '/investments': 'Investments',
  '/lend-borrow': 'Lend & Borrow',
  '/analytics': 'Analytics & Reports',
  '/insights': 'Insights',
  '/reports': 'Reports',
  '/ai': 'AI Assistant',
  '/import': 'Import',
  '/email': 'Email Integration',
  '/notifications': 'Notifications',
  '/activity-log': 'Activity Log',
  '/admin/jobs': 'Job Monitoring',
  '/settings': 'Settings',
  '/settings/appearance': 'Appearance',
  '/settings/categories': 'Categories',
  '/settings/tags': 'Tags',
  '/settings/reminders': 'Reminders',
  '/settings/export': 'Export',
  '/settings/oauth': 'OAuth Connections',
  '/settings/security': 'Security',
  '/settings/sessions': 'Sessions',
  '/settings/privacy': 'Privacy',
  '/settings/profile': 'Profile',
  '/settings/subscription': 'Subscription',
};

function formatMonthYear(year: string, month: string): string {
  const date = new Date(parseInt(year), parseInt(month));
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export function usePageTitle(): string {
  const location = useLocation();

  // Check for exact match first
  if (PAGE_TITLES[location.pathname]) {
    return PAGE_TITLES[location.pathname];
  }

  // Check for pattern matches with dynamic content
  if (location.pathname.startsWith('/transactions/edit/')) {
    return 'Edit Transaction';
  }
  if (location.pathname.startsWith('/accounts/edit/')) {
    return 'Edit Account';
  }
  if (location.pathname.startsWith('/budgets/edit/')) {
    return 'Edit Budget';
  }

  // Budget month details: /budgets/:year/:month
  const budgetMonthMatch = location.pathname.match(/^\/budgets\/(\d{4})\/(\d{1,2})$/);
  if (budgetMonthMatch) {
    const [, year, month] = budgetMonthMatch;
    return `Budgets / ${formatMonthYear(year, month)}`;
  }

  if (location.pathname.startsWith('/groups/edit/')) {
    return 'Edit Group';
  }
  if (location.pathname.startsWith('/investments/edit/')) {
    return 'Edit Investment';
  }
  if (location.pathname.startsWith('/lend-borrow/edit/')) {
    return 'Edit Lend/Borrow';
  }
  if (location.pathname.startsWith('/reconciliation/')) {
    return 'Reconciliation';
  }

  // Generic breadcrumb fallback - convert path to readable title
  const pathParts = location.pathname.split('/').filter(Boolean);
  if (pathParts.length > 0) {
    // Take the last meaningful part and capitalize it
    const lastPart = pathParts[pathParts.length - 1];
    // Skip if it looks like an ID (UUID or number)
    if (!/^[0-9a-f-]{36}$/.test(lastPart) && !/^\d+$/.test(lastPart)) {
      return lastPart.split('-').map(capitalize).join(' ');
    }
    // If last part is an ID, use the second-to-last part
    if (pathParts.length > 1) {
      const secondLast = pathParts[pathParts.length - 2];
      return secondLast.split('-').map(capitalize).join(' ');
    }
  }

  // Final fallback - show the main section
  return 'Dashboard';
}
