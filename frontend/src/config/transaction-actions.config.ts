/**
 * Transaction Actions Configuration
 *
 * Centralized configuration for all transaction dropdown menu actions.
 * Defines menu structure for different contexts (table, cards, detail drawer).
 *
 * Usage:
 * - Import the appropriate config based on context
 * - Pass to reusable menu components
 * - Extends with conditional actions based on transaction state
 */

import { Edit, History, Trash2, Users, HandCoins, Link2, Upload, Repeat } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/**
 * Action ID enum for type-safe action handling
 */
export enum TransactionActionId {
  EDIT = 'edit',
  DELETE = 'delete',
  HISTORY = 'history',
  ATTACHMENT = 'attachment',
  LINK = 'link',
  CONVERT_TO_GROUP = 'convertToGroupExpense',
  CONVERT_TO_LEND_BORROW = 'convertToLendBorrow',
  UNMERGE = 'unmerge',
  MARK = 'mark',
  DUPLICATE = 'duplicate',
}

/**
 * Transaction Action Config
 */
export interface TransactionAction {
  id: TransactionActionId | string;
  label: string;
  icon: LucideIcon;
  variant?: 'default' | 'destructive' | 'secondary' | 'ghost' | 'outline';
  showLabel?: boolean;
  disabled?: boolean;
  tooltip?: string;
  condition?: (transaction: any) => boolean;
}

/**
 * Base actions available in most contexts
 */
export const TRANSACTION_BASE_ACTIONS: TransactionAction[] = [
  {
    id: TransactionActionId.EDIT,
    label: 'Full Edit',
    icon: Edit,
    variant: 'default',
    showLabel: true,
  },
  {
    id: TransactionActionId.DELETE,
    label: 'Delete',
    icon: Trash2,
    variant: 'destructive',
    showLabel: true,
  },
];

/**
 * Table context actions - Full Edit, History, Attachment, Link, Delete
 */
export const TRANSACTION_TABLE_ACTIONS: TransactionAction[] = [
  {
    id: TransactionActionId.EDIT,
    label: 'Full Edit',
    icon: Edit,
    variant: 'default',
    showLabel: false,
  },
  {
    id: TransactionActionId.ATTACHMENT,
    label: 'Add Attachment',
    icon: Upload,
    variant: 'secondary',
    showLabel: false,
  },
  {
    id: TransactionActionId.HISTORY,
    label: 'View History',
    icon: History,
    variant: 'secondary',
    showLabel: false,
    condition: (tx: any) => !!tx.hasHistory,
  },
  {
    id: TransactionActionId.LINK,
    label: 'Link to Other Entity',
    icon: Link2,
    variant: 'secondary',
    showLabel: false,
    condition: (tx: any) => !tx.sourceId || tx.sourceType === 'manual',
  },
  {
    id: TransactionActionId.CONVERT_TO_GROUP,
    label: 'Convert to Group Expense',
    icon: Users,
    variant: 'secondary',
    showLabel: false,
    condition: (tx: any) => !tx.sourceId || tx.sourceType === 'manual',
  },
  {
    id: TransactionActionId.CONVERT_TO_LEND_BORROW,
    label: 'Convert to Lend/Borrow',
    icon: HandCoins,
    variant: 'secondary',
    showLabel: false,
    condition: (tx: any) => !tx.sourceId || tx.sourceType === 'manual',
  },
  {
    id: TransactionActionId.DELETE,
    label: 'Delete',
    icon: Trash2,
    variant: 'destructive',
    showLabel: false,
  },
];

/**
 * Card context actions - Edit, History, Delete with labels visible
 */
export const TRANSACTION_CARD_ACTIONS: TransactionAction[] = [
  {
    id: TransactionActionId.EDIT,
    label: 'Edit',
    icon: Edit,
    variant: 'default',
    showLabel: true,
  },
  {
    id: TransactionActionId.HISTORY,
    label: 'History',
    icon: History,
    variant: 'secondary',
    showLabel: true,
    condition: (tx: any) => !!tx.hasHistory,
  },
  {
    id: TransactionActionId.UNMERGE,
    label: 'Unmerge',
    icon: Repeat,
    variant: 'secondary',
    showLabel: true,
    condition: (tx: any) => !!tx.isMerged,
  },
  {
    id: TransactionActionId.DELETE,
    label: 'Delete',
    icon: Trash2,
    variant: 'destructive',
    showLabel: true,
  },
];

/**
 * Detail drawer context actions
 */
export const TRANSACTION_DETAIL_ACTIONS: TransactionAction[] = [
  {
    id: TransactionActionId.EDIT,
    label: 'Edit',
    icon: Edit,
    variant: 'outline',
    showLabel: true,
  },
  {
    id: TransactionActionId.LINK,
    label: 'Link',
    icon: Link2,
    variant: 'outline',
    showLabel: true,
  },
];

/**
 * Get actions filtered by conditions and availability
 */
export function getFilteredActions(
  baseActions: TransactionAction[],
  transaction: any,
  availableCallbacks?: Record<string, boolean>,
): TransactionAction[] {
  return baseActions.filter((action) => {
    // Check condition if defined
    if (action.condition && !action.condition(transaction)) {
      return false;
    }

    // Check if callback is available (for optional features)
    if (availableCallbacks) {
      const callbackKey = `on${action.id.charAt(0).toUpperCase() + action.id.slice(1)}`;
      if (callbackKey in availableCallbacks && !availableCallbacks[callbackKey]) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Quick Mark Menu Configuration
 * Submenu for marking transactions as group expenses, lend/borrow, etc.
 */
export interface QuickMarkMenuSection {
  id: string;
  label: string;
  icon: LucideIcon;
  color: 'primary' | 'success' | 'warning' | 'destructive' | 'accent';
  condition?: (transaction: any) => boolean;
}

export const QUICK_MARK_SECTIONS: QuickMarkMenuSection[] = [
  {
    id: 'group',
    label: 'Add to Group Expense',
    icon: Users,
    color: 'primary',
    condition: (tx: any) => !tx.sourceId || tx.sourceType === 'manual',
  },
  {
    id: 'lend',
    label: 'Mark as Lend/Borrow',
    icon: HandCoins,
    color: 'warning',
    condition: (tx: any) => !tx.sourceId || tx.sourceType === 'manual',
  },
  {
    id: 'category',
    label: 'Change Category',
    icon: Repeat,
    color: 'accent',
  },
];

/**
 * Action click handler type
 */
export type TransactionActionHandler = (action: string, transaction: any) => void;

/**
 * Get display name for action based on variant
 */
export function getActionDisplayName(action: TransactionAction): string {
  return action.label;
}
