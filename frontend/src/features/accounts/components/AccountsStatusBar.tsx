/**
 * AccountsStatusBar - Professional statistics bar
 */

import { memo } from 'react';
import { TrendingUp, Wallet, CheckCircle2 } from 'lucide-react';
import { AccountStatistics } from '../types';
import { useCurrency } from '@/hooks/useCurrency';
import { StatusBar } from '@/components/ui/StatusBar';

interface AccountsStatusBarProps {
  statistics: AccountStatistics;
}

/**
 * Excel-style status bar with account metrics
 *
 * Features:
 * - Compact statistics display
 * - Color-coded metrics
 * - Expandable details on hover
 */
export const AccountsStatusBar = memo<AccountsStatusBarProps>(({ statistics }) => {
  const { formatLocale } = useCurrency();

  const items = [
    {
      id: 'total-balance',
      label: 'Total Balance',
      value: formatLocale(statistics.totalBalance),
      icon: TrendingUp,
      color: statistics.totalBalance >= 0 ? '#10b981' : '#ef4444',
      details: [
        { label: 'Total Balance', value: formatLocale(statistics.totalBalance) },
        { label: 'Total Accounts', value: statistics.totalAccounts },
      ],
    },
    {
      id: 'accounts',
      label: 'Accounts',
      value: statistics.totalAccounts,
      icon: Wallet,
      color: '#3b82f6',
      details: [
        { label: 'Checking', value: statistics.accountsByType.checking || 0 },
        { label: 'Savings', value: statistics.accountsByType.savings || 0 },
        { label: 'Credit Cards', value: statistics.accountsByType.credit_card || 0 },
        { label: 'Cash', value: statistics.accountsByType.cash || 0 },
        { label: 'Investments', value: statistics.accountsByType.investment || 0 },
        { label: 'Other', value: statistics.accountsByType.other || 0 },
      ],
    },
    {
      id: 'reconciliation',
      label: 'Reconciled',
      value: `${statistics.reconciledCount}/${statistics.totalAccounts}`,
      icon: CheckCircle2,
      color: '#10b981',
      details: [
        { label: 'Reconciled', value: statistics.reconciledCount },
        { label: 'In Progress', value: statistics.inProgressCount },
        { label: 'Not Reconciled', value: statistics.notReconciledCount },
      ],
    },
  ];

  return <StatusBar items={items} />;
});

AccountsStatusBar.displayName = 'AccountsStatusBar';
