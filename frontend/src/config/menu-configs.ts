/**
 * Menu Configuration Examples
 *
 * This file demonstrates various menu configurations that can be used with
 * the ConfigDrivenMenu component. Each config shows different features like
 * variants, icons, separators, labels, and submenus.
 *
 * @see ConfigDrivenMenu in @/components/shared/ConfigDrivenMenu.tsx
 * @see MenuConfig, MenuAction types in @/types/menu.types
 */

import {
  Edit,
  Copy,
  Trash2,
  Eye,
  Share2,
  Download,
  Archive,
  Flag,
  Lock,
  MessageSquare,
  MoreVertical,
  Settings,
  Duplicate,
} from 'lucide-react';
import { MenuConfig, MenuVariant, MenuItemType, ActionMenuItem } from '@/types/menu.types';

/**
 * Transaction row actions menu
 * Example: Edit, Duplicate, Share, Delete
 */
export const createTransactionMenuConfig = (
  onEdit: (id: string) => void,
  onDuplicate: (id: string) => void,
  onShare: (id: string) => void,
  onDelete: (id: string) => void,
  transactionId: string,
): MenuConfig => ({
  id: `transaction-${transactionId}`,
  closeOnSelect: true,
  items: [
    {
      id: 'edit',
      type: MenuItemType.ACTION,
      label: 'Edit',
      icon: Edit,
      onAction: () => onEdit(transactionId),
    },
    {
      id: 'duplicate',
      type: MenuItemType.ACTION,
      label: 'Duplicate',
      icon: Copy,
      onAction: () => onDuplicate(transactionId),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'share',
      type: MenuItemType.ACTION,
      label: 'Share',
      icon: Share2,
      onAction: () => onShare(transactionId),
      shortcut: 'Cmd+S',
    },
    {
      id: 'sep-2',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'delete',
      type: MenuItemType.ACTION,
      label: 'Delete',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => onDelete(transactionId),
      confirmAction: true,
      confirmMessage: 'This action cannot be undone. Delete this transaction?',
    },
  ],
});

/**
 * Budget actions menu
 * Example: Edit, Archive, Settings, Delete
 */
export const createBudgetMenuConfig = (
  onEdit: (id: string) => void,
  onArchive: (id: string) => void,
  onSettings: (id: string) => void,
  onDelete: (id: string) => void,
  budgetId: string,
): MenuConfig => ({
  id: `budget-${budgetId}`,
  items: [
    {
      id: 'section-manage',
      type: MenuItemType.LABEL,
      label: 'Manage',
    },
    {
      id: 'edit',
      type: MenuItemType.ACTION,
      label: 'Edit Budget',
      icon: Edit,
      onAction: () => onEdit(budgetId),
    },
    {
      id: 'settings',
      type: MenuItemType.ACTION,
      label: 'Settings',
      icon: Settings,
      onAction: () => onSettings(budgetId),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'archive',
      type: MenuItemType.ACTION,
      label: 'Archive',
      icon: Archive,
      variant: MenuVariant.WARNING,
      onAction: () => onArchive(budgetId),
    },
    {
      id: 'delete',
      type: MenuItemType.ACTION,
      label: 'Delete',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => onDelete(budgetId),
      confirmAction: true,
      confirmMessage: 'Delete this budget permanently?',
    },
  ],
});

/**
 * Account context menu
 * Example: View Details, Reconcile, Export, Manage
 */
export const createAccountMenuConfig = (
  onView: (id: string) => void,
  onReconcile: (id: string) => void,
  onExport: (id: string) => void,
  onManage: (id: string) => void,
  accountId: string,
): MenuConfig => ({
  id: `account-${accountId}`,
  items: [
    {
      id: 'view',
      type: MenuItemType.ACTION,
      label: 'View Details',
      icon: Eye,
      onAction: () => onView(accountId),
    },
    {
      id: 'reconcile',
      type: MenuItemType.ACTION,
      label: 'Reconcile',
      icon: Flag,
      onAction: () => onReconcile(accountId),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'export',
      type: MenuItemType.ACTION,
      label: 'Export',
      icon: Download,
      onAction: () => onExport(accountId),
    },
    {
      id: 'manage',
      type: MenuItemType.ACTION,
      label: 'Manage Account',
      icon: Settings,
      onAction: () => onManage(accountId),
    },
  ],
});

/**
 * Group/Household actions
 * Example: Invite Members, View Expenses, Settings, Leave
 */
export const createGroupMenuConfig = (
  onInvite: (id: string) => void,
  onViewExpenses: (id: string) => void,
  onSettings: (id: string) => void,
  onLeave: (id: string) => void,
  groupId: string,
): MenuConfig => ({
  id: `group-${groupId}`,
  items: [
    {
      id: 'invite',
      type: MenuItemType.ACTION,
      label: 'Invite Members',
      icon: Share2,
      onAction: () => onInvite(groupId),
    },
    {
      id: 'view-expenses',
      type: MenuItemType.ACTION,
      label: 'View Expenses',
      icon: Eye,
      onAction: () => onViewExpenses(groupId),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'settings',
      type: MenuItemType.ACTION,
      label: 'Settings',
      icon: Settings,
      onAction: () => onSettings(groupId),
    },
    {
      id: 'leave',
      type: MenuItemType.ACTION,
      label: 'Leave Group',
      icon: Lock,
      variant: MenuVariant.WARNING,
      onAction: () => onLeave(groupId),
      confirmAction: true,
      confirmMessage: 'You will no longer have access to this group.',
    },
  ],
});

/**
 * Dashboard widget actions
 * Example: Refresh, Configure, Remove, with submenus
 */
export const createWidgetMenuConfig = (
  onRefresh: (widgetId: string) => Promise<void>,
  onConfigure: (widgetId: string) => void,
  onRemove: (widgetId: string) => void,
  widgetId: string,
): MenuConfig => ({
  id: `widget-${widgetId}`,
  items: [
    {
      id: 'refresh',
      type: MenuItemType.ACTION,
      label: 'Refresh',
      icon: Edit,
      onAction: async () => {
        await onRefresh(widgetId);
      },
    },
    {
      id: 'configure',
      type: MenuItemType.ACTION,
      label: 'Configure',
      icon: Settings,
      onAction: () => onConfigure(widgetId),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'remove',
      type: MenuItemType.ACTION,
      label: 'Remove Widget',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => onRemove(widgetId),
    },
  ],
});

/**
 * Data table row actions
 * Example: View, Edit, Copy, Flag, Delete
 */
export const createTableRowMenuConfig = (
  onView: (rowId: string) => void,
  onEdit: (rowId: string) => void,
  onCopy: (rowId: string) => void,
  onFlag: (rowId: string) => void,
  onDelete: (rowId: string) => void,
  rowId: string,
): MenuConfig => ({
  id: `row-${rowId}`,
  items: [
    {
      id: 'view',
      type: MenuItemType.ACTION,
      label: 'View',
      icon: Eye,
      onAction: () => onView(rowId),
    },
    {
      id: 'edit',
      type: MenuItemType.ACTION,
      label: 'Edit',
      icon: Edit,
      onAction: () => onEdit(rowId),
    },
    {
      id: 'copy',
      type: MenuItemType.ACTION,
      label: 'Copy',
      icon: Copy,
      onAction: () => onCopy(rowId),
      shortcut: 'Cmd+C',
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'flag',
      type: MenuItemType.ACTION,
      label: 'Flag for Review',
      icon: Flag,
      variant: MenuVariant.WARNING,
      onAction: () => onFlag(rowId),
    },
    {
      id: 'delete',
      type: MenuItemType.ACTION,
      label: 'Delete',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => onDelete(rowId),
      confirmAction: true,
      confirmMessage: 'Delete this item?',
    },
  ],
});

/**
 * Bulk actions menu
 * Example: Actions that apply to multiple selected items
 */
export const createBulkActionsMenuConfig = (
  onDelete: (count: number) => void,
  onExport: (count: number) => void,
  onTag: (count: number) => void,
  selectedCount: number,
): MenuConfig => ({
  id: 'bulk-actions',
  items: [
    {
      id: 'section-batch',
      type: MenuItemType.LABEL,
      label: `${selectedCount} items selected`,
    },
    {
      id: 'export',
      type: MenuItemType.ACTION,
      label: 'Export',
      icon: Download,
      badge: selectedCount,
      onAction: () => onExport(selectedCount),
    },
    {
      id: 'tag',
      type: MenuItemType.ACTION,
      label: 'Add Tags',
      icon: Flag,
      onAction: () => onTag(selectedCount),
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'delete',
      type: MenuItemType.ACTION,
      label: 'Delete All',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: () => onDelete(selectedCount),
      confirmAction: true,
      confirmMessage: `Delete ${selectedCount} items? This action cannot be undone.`,
    },
  ],
});

/**
 * Settings page actions menu
 * Example: Reset, Export, Import, Delete Account
 */
export const createSettingsMenuConfig = (
  onReset: () => void,
  onExport: () => void,
  onImport: () => void,
  onDeleteAccount: () => void,
): MenuConfig => ({
  id: 'settings-actions',
  items: [
    {
      id: 'export',
      type: MenuItemType.ACTION,
      label: 'Export Data',
      icon: Download,
      onAction: onExport,
    },
    {
      id: 'import',
      type: MenuItemType.ACTION,
      label: 'Import Data',
      icon: Edit,
      onAction: onImport,
    },
    {
      id: 'sep-1',
      type: MenuItemType.SEPARATOR,
    },
    {
      id: 'reset',
      type: MenuItemType.ACTION,
      label: 'Reset Settings',
      icon: Edit,
      variant: MenuVariant.WARNING,
      onAction: onReset,
      confirmAction: true,
      confirmMessage: 'Reset all settings to defaults?',
    },
    {
      id: 'delete-account',
      type: MenuItemType.ACTION,
      label: 'Delete Account',
      icon: Trash2,
      variant: MenuVariant.DESTRUCTIVE,
      onAction: onDeleteAccount,
      confirmAction: true,
      confirmMessage:
        'This will permanently delete your account and all associated data. This action cannot be undone.',
    },
  ],
});
