/**
 * AccountIcon - the account's bank logo when its bank is recognised, else its type icon
 */

import { memo } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { getAccountBankLogo } from '@/lib/brand-logos';
import { getAccountTypeConfig } from '../config/account-type-config';

interface AccountIconProps {
  account: { type: string; name?: string | null; bankName?: string | null };
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** `inverse` is for icons sitting on a solid primary background. */
  variant?: 'tinted' | 'inverse';
  className?: string;
}

// Design system: 8px grid-based sizes
const sizeClasses = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
  xl: 'h-16 w-16',
};

const iconSizes = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-8 w-8',
};

const logoPadding = {
  sm: 'p-1',
  md: 'p-1.5',
  lg: 'p-1.5',
  xl: 'p-2',
};

export const AccountIcon = memo<AccountIconProps>(
  ({ account, size = 'md', variant = 'tinted', className = '' }) => {
    const config = getAccountTypeConfig(account.type);
    const Icon = config.icon;
    const colors =
      variant === 'inverse'
        ? 'bg-primary-foreground/10 text-primary-foreground border-primary-foreground/10'
        : `${config.bgColor} ${config.color} ${config.borderColor}`;

    return (
      <BrandLogo
        logo={getAccountBankLogo(account)}
        className={`${sizeClasses[size]} ${logoPadding[size]} ${className}`}
        fallback={
          <div
            className={`${sizeClasses[size]} shrink-0 flex items-center justify-center rounded-lg border ${colors} ${className}`}
            aria-label={`${config.label} account`}
          >
            <Icon className={iconSizes[size]} strokeWidth={2} />
          </div>
        }
      />
    );
  },
);

AccountIcon.displayName = 'AccountIcon';
