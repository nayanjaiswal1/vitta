import {
  LayoutDashboard,
  ArrowLeftRight,
  BookOpen,
  Wallet,
  Target,
  Users,
  TrendingUp,
  BarChart3,
  Activity,
  Settings,
  Server,
  Database,
  GitBranch,
} from 'lucide-react';
import { FeatureFlag } from '@/types/settings.types';

export interface SidebarMenuItem {
  id: string;
  label: string;
  href: string;
  icon: any;
  feature?: FeatureFlag;
  badge?: string;
  children?: SidebarMenuItem[];
}

export interface SidebarMenuGroup {
  id: string;
  label: string;
  defaultOpen?: boolean;
  items: SidebarMenuItem[];
}

/**
 * Core navigation items (always visible at the top)
 */
export const coreMenuItems: SidebarMenuItem[] = [
  {
    id: 'salary-flow',
    label: 'Salary Flow',
    href: '/salary-flow',
    icon: GitBranch,
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/',
    icon: LayoutDashboard,
    feature: FeatureFlag.DASHBOARD,
  },
  {
    id: 'ledger',
    label: 'Ledger',
    href: '/ledger',
    icon: BookOpen,
    feature: FeatureFlag.BASIC_TRANSACTIONS,
  },
  {
    id: 'transactions',
    label: 'Transactions',
    href: '/transactions',
    icon: ArrowLeftRight,
    feature: FeatureFlag.BASIC_TRANSACTIONS,
  },
  {
    id: 'accounts',
    label: 'Accounts',
    href: '/accounts',
    icon: Wallet,
    feature: FeatureFlag.MULTIPLE_ACCOUNTS,
  },
  {
    id: 'budgets',
    label: 'Budgets',
    href: '/budgets',
    icon: Target,
    feature: FeatureFlag.BASIC_BUDGETS,
  },
];

/**
 * Grouped navigation items (collapsible sections)
 */
export const menuGroups: SidebarMenuGroup[] = [
  {
    id: 'finance',
    label: 'Finance',
    defaultOpen: false,
    items: [
      {
        id: 'shared-finance',
        label: 'Money & People',
        href: '/shared-finance/groups',
        icon: Users,
        feature: FeatureFlag.GROUPS,
      },
      {
        id: 'investments',
        label: 'Investments',
        href: '/investments',
        icon: TrendingUp,
        feature: FeatureFlag.INVESTMENTS,
      },
    ],
  },
  {
    id: 'analysis',
    label: 'Analysis',
    defaultOpen: false,
    items: [
      {
        id: 'analytics',
        label: 'Analytics & Reports',
        href: '/analytics',
        icon: BarChart3,
        feature: FeatureFlag.ADVANCED_ANALYTICS,
      },
      {
        id: 'data-quality',
        label: 'Data Quality',
        href: '/data-quality',
        icon: Database,
      },
    ],
  },
];

/**
 * System navigation items (pinned at bottom).
 * Settings lives inside the profile menu on the user card, not here.
 */
export const systemMenuItems: SidebarMenuItem[] = [
  {
    id: 'activity-log',
    label: 'Activity Log',
    href: '/activity-log',
    icon: Activity,
    feature: FeatureFlag.ACTIVITY_TRACKING,
  },
];

/**
 * Admin navigation items (only visible to admins)
 */
export const adminMenuItems: SidebarMenuItem[] = [
  {
    id: 'admin-super',
    label: 'Super Admin',
    href: '/admin/super',
    icon: Settings,
    feature: FeatureFlag.ADMIN_PANEL,
  },
  {
    id: 'admin-jobs',
    label: 'Job Monitoring',
    href: '/admin/jobs',
    icon: Server,
    feature: FeatureFlag.ADMIN_PANEL,
  },
];
