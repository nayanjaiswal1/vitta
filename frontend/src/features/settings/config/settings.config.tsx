import {
  Folder,
  Tag,
  Bell,
  Shield,
  SlidersHorizontal,
  Plug,
  KeyRound,
  Database,
  type LucideIcon,
} from 'lucide-react';

export interface SettingsNavItem {
  /** Route segment under /settings. */
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

export const SETTINGS_NAV: { label: string; items: SettingsNavItem[] }[] = [
  {
    label: 'Account',
    items: [
      {
        id: 'appearance',
        label: 'General',
        description: 'Language, currency, theme and transaction dates.',
        icon: SlidersHorizontal,
      },
      {
        id: 'security',
        label: 'Security',
        description: 'Two-factor authentication and signed-in devices.',
        icon: Shield,
      },
    ],
  },
  {
    label: 'Organize',
    items: [
      {
        id: 'categories',
        label: 'Categories',
        description: 'Group transactions for budgets and reports.',
        icon: Folder,
      },
      { id: 'tags', label: 'Tags', description: 'Free-form labels for transactions.', icon: Tag },
      {
        id: 'reminders',
        label: 'Reminders',
        description: 'Bill and payment reminders.',
        icon: Bell,
      },
    ],
  },
  {
    label: 'Integrations',
    items: [
      {
        id: 'email',
        label: 'Connections',
        description: 'Import from email receipts and sync Splitwise.',
        icon: Plug,
      },
      {
        id: 'api-tokens',
        label: 'API tokens',
        description: 'Let AI agents and MCP tools access your data.',
        icon: KeyRound,
      },
    ],
  },
  {
    label: 'Data',
    items: [
      {
        id: 'data',
        label: 'Export & privacy',
        description: 'Download your data or delete your account.',
        icon: Database,
      },
    ],
  },
];
