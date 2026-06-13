/**
 * Account dropdown menu configuration
 * Centralizes account action definitions (icon, label, handler)
 */

import { Edit2, Trash2, RefreshCcw, LucideIcon } from 'lucide-react';
import { AccountWithStatus } from '@/types/account.types';

export interface MenuAction<T> {
  id: string;
  icon: LucideIcon;
  label: string;
  onClick: (data: T) => void;
  className?: string;
  separator?: 'before' | 'after';
}

export interface MenuConfig<T> {
  label: string;
  actions: MenuAction<T>[];
}

/**
 * Account actions configuration
 * Used by ConfigDrivenMenu to render dropdown items
 */
export const createAccountMenuConfig = (
  account: AccountWithStatus,
  handlers: {
    onReconcile: (account: AccountWithStatus) => void;
    onEdit: (account: AccountWithStatus) => void;
    onDelete: (id: string, name: string) => void;
  },
): MenuConfig<AccountWithStatus> => {
  return {
    label: 'Actions',
    actions: [
      {
        id: 'reconcile',
        icon: RefreshCcw,
        label: 'Reconcile Account',
        onClick: () => handlers.onReconcile(account),
      },
      {
        id: 'edit',
        icon: Edit2,
        label: 'Edit Details',
        onClick: () => handlers.onEdit(account),
      },
      {
        id: 'delete',
        icon: Trash2,
        label: 'Delete Account',
        onClick: () => handlers.onDelete(account.id, account.name),
        className: 'text-error-700 focus:text-error-700 focus:bg-error-50',
        separator: 'before',
      },
    ],
  };
};
