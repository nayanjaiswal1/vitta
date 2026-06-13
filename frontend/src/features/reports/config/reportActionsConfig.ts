/**
 * Report card dropdown menu configuration
 * Config-driven approach for menu items and actions
 */

import { Play, Download, Edit, Copy, Star, Trash2, LucideIcon } from 'lucide-react';
import { Report } from '../types';

export interface ReportActionMenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  variant?: 'default' | 'destructive';
  section?: 'primary' | 'secondary' | 'danger';
}

export interface ReportActionsConfig {
  items: ReportActionMenuItem[];
}

/**
 * Report card actions configuration
 * Defines all available actions in the dropdown menu
 */
export const REPORT_ACTIONS_CONFIG: ReportActionsConfig = {
  items: [
    {
      id: 'generate',
      label: 'Generate Report',
      icon: Play,
      section: 'primary',
    },
    {
      id: 'view-generated',
      label: 'View Generated',
      icon: Download,
      section: 'primary',
    },
    {
      id: 'edit',
      label: 'Edit',
      icon: Edit,
      section: 'secondary',
    },
    {
      id: 'duplicate',
      label: 'Duplicate',
      icon: Copy,
      section: 'secondary',
    },
    {
      id: 'toggle-favorite',
      label: 'favorite',
      icon: Star,
      section: 'secondary',
    },
    {
      id: 'delete',
      label: 'Delete',
      icon: Trash2,
      variant: 'destructive',
      section: 'danger',
    },
  ],
};

/**
 * Get action config by ID
 */
export function getReportActionConfig(actionId: string): ReportActionMenuItem | undefined {
  return REPORT_ACTIONS_CONFIG.items.find((item) => item.id === actionId);
}

/**
 * Get actions grouped by section
 */
export function getReportActionsBySection(
  section: 'primary' | 'secondary' | 'danger',
): ReportActionMenuItem[] {
  return REPORT_ACTIONS_CONFIG.items.filter((item) => item.section === section);
}

/**
 * Get toggle favorite label
 */
export function getFavoriteLabelForReport(isFavorite: boolean): string {
  return isFavorite ? 'Remove from Favorites' : 'Add to Favorites';
}
