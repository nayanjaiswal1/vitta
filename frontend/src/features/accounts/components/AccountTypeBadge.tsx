/**
 * AccountTypeBadge - Design system compliant type indicator
 */

import { memo } from 'react';
import { AccountType } from '@/types/entities';
import { getAccountTypeConfig } from '../config/account-type-config';

interface AccountTypeBadgeProps {
  type: AccountType;
  showIcon?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Enterprise badge with design system tokens
 *
 * Design system:
 * - sm: h-5 (20px) - Compact tables
 * - md: h-6 (24px) - Default
 * - Font: 11px/600/uppercase/0.5px tracking
 * - Border radius: 6px (md)
 * - WCAG AA compliant colors
 */
export const AccountTypeBadge = memo<AccountTypeBadgeProps>(
  ({ type, showIcon = false, size = 'md', className = '' }) => {
    const config = getAccountTypeConfig(type);

    if (!config || !config.icon) {
      console.error('AccountTypeBadge: Invalid config for type:', type, config);
      return null;
    }

    const Icon = config.icon;

    // Design system: height-based sizing (8px grid)
    const sizeClasses = {
      sm: 'h-5 px-2 text-[11px] leading-[16px]',      // 20px height
      md: 'h-6 px-2.5 text-[11px] leading-[16px]',    // 24px height
    };

    const iconSizes = {
      sm: 'h-3 w-3',      // 12px
      md: 'h-3.5 w-3.5',  // 14px
    };

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-md font-semibold uppercase tracking-wide ${config.bgColor} ${config.color} border ${config.borderColor} ${sizeClasses[size]} ${className}`}
        aria-label={`${config.label} account type`}
      >
        {showIcon && <Icon className={iconSizes[size]} strokeWidth={2.5} aria-hidden="true" />}
        {config.label}
      </span>
    );
  }
);

AccountTypeBadge.displayName = 'AccountTypeBadge';
