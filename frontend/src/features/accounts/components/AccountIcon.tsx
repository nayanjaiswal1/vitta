/**
 * AccountIcon - Display account type icon with design system
 */

import { memo } from 'react';
import { AccountType } from '@/types/entities';
import { getAccountTypeConfig } from '../config/account-type-config';

interface AccountIconProps {
  type: AccountType;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Enterprise account icon with consistent sizing
 *
 * Design system sizes:
 * - sm: 32×32px (table compact)
 * - md: 40×40px (default, table standard)
 * - lg: 48×48px (cards)
 * - xl: 64×64px (detail pages)
 *
 * All icons use 8px border radius and 2px stroke weight
 */
export const AccountIcon = memo<AccountIconProps>(({ type, size = 'md', className = '' }) => {
  const config = getAccountTypeConfig(type);

  if (!config || !config.icon) {
    console.error('AccountIcon: Invalid config for type:', type, config);
    return null;
  }

  const Icon = config.icon;

  // Design system: 8px grid-based sizes
  const sizeClasses = {
    sm: 'h-8 w-8',      // 32px = 4 × 8px
    md: 'h-10 w-10',    // 40px = 5 × 8px
    lg: 'h-12 w-12',    // 48px = 6 × 8px
    xl: 'h-16 w-16',    // 64px = 8 × 8px
  };

  const iconSizes = {
    sm: 'h-4 w-4',      // 16px
    md: 'h-5 w-5',      // 20px
    lg: 'h-6 w-6',      // 24px
    xl: 'h-8 w-8',      // 32px
  };

  return (
    <div
      className={`${sizeClasses[size]} flex items-center justify-center rounded-lg ${config.bgColor} ${config.color} border ${config.borderColor} ${className}`}
      aria-label={`${config.label} account`}
    >
      <Icon className={iconSizes[size]} strokeWidth={2} />
    </div>
  );
});

AccountIcon.displayName = 'AccountIcon';
