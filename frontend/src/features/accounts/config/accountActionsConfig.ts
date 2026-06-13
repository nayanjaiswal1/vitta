/**
 * Account actions dropdown menu configuration
 * Config-driven approach for account management actions
 */

import { RefreshCcw, Edit2, Trash2, LucideIcon } from 'lucide-react';
import { AccountWithStatus } from '@/types/account.types';

export interface AccountActionMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  variant?: 'default' | 'destructive';
  section?: 'primary' | 'danger';
}

export interface AccountActionsMenuConfig {
  items: AccountActionMenuItem[];
  /** Typography spec for label */
  labelClass: string;
  /** Typography spec for label container */
  labelContainerClass: string;
}

/**
 * Account actions configuration
 * Defines all available actions in the account dropdown menu
 * Maintains WCAG AAA compliance standards
 */
export const ACCOUNT_ACTIONS_CONFIG: AccountActionsMenuConfig = {
  items: [
    {
      id: 'reconcile',
      label: 'Reconcile Account',
      icon: RefreshCcw,
      section: 'primary',
    },
    {
      id: 'edit',
      label: 'Edit Details',
      icon: Edit2,
      section: 'primary',
    },
    {
      id: 'delete',
      label: 'Delete Account',
      icon: Trash2,
      variant: 'destructive',
      section: 'danger',
    },
  ],
  // Typography configuration: text-[14px] leading-[20px] font-medium
  labelClass: 'text-[14px] leading-[20px] font-medium',
  // Container: text-[11px] leading-[16px] font-semibold uppercase tracking-wide
  labelContainerClass:
    'text-[11px] leading-[16px] font-semibold text-muted-foreground uppercase tracking-wide',
};

/**
 * Get action config by ID
 */
export function getAccountActionConfig(actionId: string): AccountActionMenuItem | undefined {
  return ACCOUNT_ACTIONS_CONFIG.items.find((item) => item.id === actionId);
}

/**
 * Get actions grouped by section
 */
export function getAccountActionsBySection(section: 'primary' | 'danger'): AccountActionMenuItem[] {
  return ACCOUNT_ACTIONS_CONFIG.items.filter((item) => item.section === section);
}

/**
 * Get all primary actions
 */
export function getPrimaryAccountActions(): AccountActionMenuItem[] {
  return getAccountActionsBySection('primary');
}

/**
 * Get all danger actions
 */
export function getDangerAccountActions(): AccountActionMenuItem[] {
  return getAccountActionsBySection('danger');
}
