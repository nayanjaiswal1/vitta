/**
 * ReconciliationStatusBadge - WCAG AA compliant status indicator
 */

import { memo } from 'react';
import { CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { ReconciliationStatus } from '@/types/account.types';

interface ReconciliationStatusBadgeProps {
  status?: ReconciliationStatus;
  showIcon?: boolean;
  iconOnly?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

interface StatusConfig {
  label: string;
  icon: typeof CheckCircle2;
  bgColor: string;
  textColor: string;
  borderColor: string;
  ariaLabel: string;
}

/**
 * Enterprise status badge with WCAG AA colors
 *
 * Design system: semantic tokens only (theme-/dark-mode-aware).
 * - Reconciled: text-success on bg-success/10
 * - In Progress: text-warning on bg-warning/10
 * - Not Reconciled: amber on bg-amber-500/10
 */
export const ReconciliationStatusBadge = memo<ReconciliationStatusBadgeProps>(
  ({ status = 'none', showIcon = true, iconOnly = false, size = 'md', className = '' }) => {
    const configs: Record<string, StatusConfig> = {
      reconciled: {
        label: 'Reconciled',
        icon: CheckCircle2,
        bgColor: 'bg-emerald-500/10',
        textColor: 'text-emerald-400',
        borderColor: 'border-emerald-500/20',
        ariaLabel: 'Account is reconciled with statements',
      },
      in_progress: {
        label: 'In Progress',
        icon: Clock,
        bgColor: 'bg-warning/10',
        textColor: 'text-warning',
        borderColor: 'border-warning/30',
        ariaLabel: 'Reconciliation in progress',
      },
      none: {
        label: 'Not Reconciled',
        icon: AlertCircle,
        bgColor: 'bg-amber-500/10',
        textColor: 'text-amber-400',
        borderColor: 'border-amber-500/20',
        ariaLabel: 'Account not yet reconciled',
      },
      not_started: {
        label: 'Not Reconciled',
        icon: AlertCircle,
        bgColor: 'bg-amber-500/10',
        textColor: 'text-amber-400',
        borderColor: 'border-amber-500/20',
        ariaLabel: 'Account not yet reconciled',
      },
    };

    const normalizedStatus = status || 'none';
    const config = configs[normalizedStatus] || configs.none;

    if (!config || !config.icon) {
      console.error('ReconciliationStatusBadge: Invalid config for status:', status, config);
      return null;
    }

    const Icon = config.icon;

    // Design system: height-based sizing
    const sizeClasses = {
      sm: 'h-5 px-2 text-[11px] leading-[16px]', // 20px height
      md: 'h-6 px-2.5 text-[11px] leading-[16px]', // 24px height
    };

    const iconSizes = {
      sm: 'h-3 w-3', // 12px
      md: 'h-3.5 w-3.5', // 14px
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md font-semibold ${config.bgColor} ${config.textColor} border ${config.borderColor} ${iconOnly ? 'h-4 w-4 justify-center !border-transparent !bg-transparent' : sizeClasses[size]} ${className}`}
        title={iconOnly ? config.label : undefined}
        aria-label={config.ariaLabel}
        role="status"
      >
        {(showIcon || iconOnly) && (
          <Icon
            className={iconOnly ? 'h-2.5 w-2.5' : iconSizes[size]}
            strokeWidth={2.5}
            aria-hidden="true"
          />
        )}
        {!iconOnly && config.label}
      </span>
    );
  },
);

ReconciliationStatusBadge.displayName = 'ReconciliationStatusBadge';
