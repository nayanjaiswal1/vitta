/**
 * Report dropdown menu configuration
 * Centralizes report action definitions
 */

import { Edit, FileText, Play, Copy, Trash2, Star, Download, LucideIcon } from 'lucide-react';
import { Report } from '@/features/reports/types';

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
 * Report actions configuration for dropdown menu
 * Used by ConfigDrivenMenu to render dropdown items
 */
export const createReportMenuConfig = (
  report: Report,
  handlers: {
    onGenerate: (report: Report) => void;
    onViewGenerated: (report: Report) => void;
    onEdit: (report: Report) => void;
    onDuplicate: (report: Report) => void;
    onToggleFavorite: (report: Report) => void;
    onDelete: (report: Report) => void;
  },
): MenuConfig<Report> => {
  return {
    label: 'Actions',
    actions: [
      {
        id: 'generate',
        icon: Play,
        label: 'Generate Report',
        onClick: () => handlers.onGenerate(report),
      },
      {
        id: 'view-generated',
        icon: Download,
        label: 'View Generated',
        onClick: () => handlers.onViewGenerated(report),
      },
      {
        id: 'edit',
        icon: Edit,
        label: 'Edit',
        onClick: () => handlers.onEdit(report),
        separator: 'before',
      },
      {
        id: 'duplicate',
        icon: Copy,
        label: 'Duplicate',
        onClick: () => handlers.onDuplicate(report),
      },
      {
        id: 'toggle-favorite',
        icon: Star,
        label: report.isFavorite ? 'Remove from Favorites' : 'Add to Favorites',
        onClick: () => handlers.onToggleFavorite(report),
      },
      {
        id: 'delete',
        icon: Trash2,
        label: 'Delete',
        onClick: () => handlers.onDelete(report),
        className: 'text-destructive focus:text-destructive focus:bg-destructive/10',
        separator: 'before',
      },
    ],
  };
};
