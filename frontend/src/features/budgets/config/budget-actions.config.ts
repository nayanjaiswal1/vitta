/**
 * Budget action menu configuration
 * Defines available actions for budget items with metadata
 */

import { Edit, Trash2, Copy, DollarSign } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface BudgetActionConfig {
  id: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  variant?: 'default' | 'destructive';
  shortcut?: string;
}

export interface BudgetMenuConfig {
  actions: BudgetActionConfig[];
}

/**
 * Budget action definitions
 */
export const BUDGET_ACTIONS: Record<string, BudgetActionConfig> = {
  EDIT: {
    id: 'edit',
    label: 'Edit Budget',
    icon: Edit,
    description: 'Modify budget amount and settings',
    variant: 'default',
    shortcut: '⌘E',
  },
  DUPLICATE: {
    id: 'duplicate',
    label: 'Copy to Next Month',
    icon: Copy,
    description: 'Create the same budget for the following month',
    variant: 'default',
    shortcut: '⌘D',
  },
  VIEW_DETAILS: {
    id: 'view-details',
    label: 'View Details',
    icon: DollarSign,
    description: 'See detailed budget breakdown',
    variant: 'default',
  },
  DELETE: {
    id: 'delete',
    label: 'Delete Budget',
    icon: Trash2,
    description: 'Remove this budget permanently',
    variant: 'destructive',
    shortcut: '⌘⌫',
  },
};

/**
 * Default budget menu configuration
 * Defines which actions are available and their order
 */
export const DEFAULT_BUDGET_MENU: BudgetMenuConfig = {
  actions: [
    BUDGET_ACTIONS.EDIT,
    BUDGET_ACTIONS.DUPLICATE,
    BUDGET_ACTIONS.VIEW_DETAILS,
    // Separator is handled by component
    BUDGET_ACTIONS.DELETE,
  ],
};

/**
 * Minimal budget menu (for constrained layouts)
 */
export const MINIMAL_BUDGET_MENU: BudgetMenuConfig = {
  actions: [BUDGET_ACTIONS.EDIT, BUDGET_ACTIONS.DELETE],
};

/**
 * Get budget menu configuration
 * @param variant - Menu variant type
 * @returns Menu configuration
 */
export function getBudgetMenuConfig(variant: 'default' | 'minimal' = 'default'): BudgetMenuConfig {
  const configs: Record<string, BudgetMenuConfig> = {
    default: DEFAULT_BUDGET_MENU,
    minimal: MINIMAL_BUDGET_MENU,
  };
  return configs[variant] || DEFAULT_BUDGET_MENU;
}

/**
 * Get action by ID
 */
export function getBudgetAction(actionId: string): BudgetActionConfig | undefined {
  return BUDGET_ACTIONS[
    Object.keys(BUDGET_ACTIONS).find((key) => BUDGET_ACTIONS[key].id === actionId)
  ];
}

/**
 * Separator action for menu grouping
 */
export const BUDGET_ACTION_SEPARATOR = {
  id: 'separator',
  label: '',
  icon: null,
  isSeparator: true,
} as any;
