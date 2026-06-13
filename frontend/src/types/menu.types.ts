/**
 * Menu System Type Definitions
 *
 * Unified types for building config-driven menus throughout the application.
 * Supports flexible menu item configuration, variants, icons, and custom styling.
 */

import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * Menu item variant - determines visual style and behavior
 */
export enum MenuVariant {
  DEFAULT = 'default',
  DESTRUCTIVE = 'destructive',
  WARNING = 'warning',
  SUCCESS = 'success',
  SECONDARY = 'secondary',
  GHOST = 'ghost',
}

/**
 * Menu item type - determines rendering behavior
 */
export enum MenuItemType {
  ACTION = 'action',
  SEPARATOR = 'separator',
  LABEL = 'label',
  SUBMENU = 'submenu',
}

/**
 * Base menu item configuration
 */
export interface BaseMenuItem {
  id: string;
  type?: MenuItemType;
  label?: string;
  variant?: MenuVariant;
  disabled?: boolean;
  hidden?: boolean;
  className?: string;
}

/**
 * Action menu item - triggers a callback when clicked
 */
export interface ActionMenuItem extends BaseMenuItem {
  type?: MenuItemType.ACTION;
  icon?: LucideIcon | string;
  iconClassName?: string;
  label: string;
  shortcut?: string;
  badge?: string | number;
  badgeVariant?: 'default' | 'destructive' | 'secondary' | 'outline';
  onAction: (item: ActionMenuItem) => void | Promise<void>;
  confirmAction?: boolean;
  confirmMessage?: string;
}

/**
 * Separator menu item - visual divider
 */
export interface SeparatorMenuItem extends BaseMenuItem {
  type: MenuItemType.SEPARATOR;
  label?: never;
  onAction?: never;
}

/**
 * Label menu item - section header
 */
export interface LabelMenuItem extends BaseMenuItem {
  type: MenuItemType.LABEL;
  label: string;
}

/**
 * Submenu item - groups related actions
 */
export interface SubmenuMenuItem extends BaseMenuItem {
  type: MenuItemType.SUBMENU;
  label: string;
  icon?: LucideIcon | string;
  items: MenuAction[];
  iconClassName?: string;
}

/**
 * Union type for all menu items
 */
export type MenuAction = ActionMenuItem | SeparatorMenuItem | LabelMenuItem | SubmenuMenuItem;

/**
 * Menu configuration - root menu structure
 */
export interface MenuConfig {
  id: string;
  items: MenuAction[];
  className?: string;
  maxWidth?: string;
  closeOnSelect?: boolean;
}

/**
 * Type guard functions
 */
export function isActionMenuItem(item: MenuAction): item is ActionMenuItem {
  return item.type === MenuItemType.ACTION || (!('type' in item) && 'onAction' in item);
}

export function isSeparatorMenuItem(item: MenuAction): item is SeparatorMenuItem {
  return item.type === MenuItemType.SEPARATOR;
}

export function isLabelMenuItem(item: MenuAction): item is LabelMenuItem {
  return item.type === MenuItemType.LABEL;
}

export function isSubmenuMenuItem(item: MenuAction): item is SubmenuMenuItem {
  return item.type === MenuItemType.SUBMENU;
}

/**
 * Variant-to-button variant mapping
 */
export const MENU_VARIANT_TO_BUTTON_VARIANT: Record<
  MenuVariant,
  'default' | 'destructive' | 'secondary' | 'ghost' | 'outline'
> = {
  [MenuVariant.DEFAULT]: 'default',
  [MenuVariant.DESTRUCTIVE]: 'destructive',
  [MenuVariant.WARNING]: 'secondary',
  [MenuVariant.SUCCESS]: 'secondary',
  [MenuVariant.SECONDARY]: 'secondary',
  [MenuVariant.GHOST]: 'ghost',
};
