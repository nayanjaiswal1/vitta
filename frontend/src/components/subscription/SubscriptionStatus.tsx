import { useSubscriptionStatus } from '@/hooks/useFeatureAccess';
import { HStack } from '@/components/ui/Stack';
import { SubscriptionTier } from '@/types/settings.types';
import { HStack } from '@/components/ui/Stack';
import { useNavigate } from 'react-router-dom';
import { Crown, TrendingUp, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { HStack } from '@/components/ui/Stack';
import { Button } from '@/components/ui/button';
import { HStack } from '@/components/ui/Stack';

interface SubscriptionStatusProps {
  variant?: 'compact' | 'detailed';
  showUpgrade?: boolean;
}

const TIER_CONFIG = {
  [SubscriptionTier.FREE]: {
    label: 'Free',
    color: 'text-muted-foreground',
    bgColor: 'bg-muted',
    icon: null,
  },
  [SubscriptionTier.BASIC]: {
    label: 'Basic',
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    icon: TrendingUp,
  },
  [SubscriptionTier.PREMIUM]: {
    label: 'Premium',
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    icon: Crown,
  },
  [SubscriptionTier.ENTERPRISE]: {
    label: 'Enterprise',
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    icon: Crown,
  },
};

/**
 * Display subscription tier and usage information
 */
export function SubscriptionStatus({
  variant = 'compact',
  showUpgrade = true,
}: SubscriptionStatusProps) {
  const { tier, isActive, usage, limits } = useSubscriptionStatus();
  const navigate = useNavigate();
  const config = TIER_CONFIG[tier];
  const Icon = config.icon;

  // Calculate usage percentages
  const transactionUsage =
    limits.maxTransactionsPerMonth === null
      ? 0
      : (usage.transactionsCount / limits.maxTransactionsPerMonth) * 100;

  const accountUsage =
    limits.maxAccounts === null ? 0 : (usage.accountsCount / limits.maxAccounts) * 100;

  // Determine if any usage is high (>80%)
  const hasHighUsage = transactionUsage > 80 || accountUsage > 80;
  const hasWarning = !isActive || hasHighUsage;

  if (variant === 'compact') {
    return (
      <div
        className={cn(
          'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-colors hover:opacity-80',
          config.bgColor,
          config.color,
        )}
        onClick={() => navigate('/settings/subscription')}
        title="View subscription details"
      >
        {Icon && <Icon className="h-4 w-4" />}
        <span>{config.label}</span>
        {hasWarning && <AlertCircle className="h-3 w-3 text-warning" />}
      </div>
    );
  }

  return (
    <div className={cn('rounded-lg border p-4 space-y-3', config.bgColor)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className={cn("flex items-center gap-2")}>
          {Icon && <Icon className={cn('h-5 w-5', config.color)} />}
          <h3 className={cn('font-semibold', config.color)}>{config.label} Plan</h3>
        </div>
        {showUpgrade && tier !== SubscriptionTier.ENTERPRISE && (
          <Button onClick={() => navigate('/settings/subscription')} variant="default" size="sm">
            Upgrade
          </Button>
        )}
      </div>

      {/* Status */}
      {!isActive && (
        <div className="flex items-center gap-2 text-sm text-warning text-warning">
          <AlertCircle className="h-4 w-4" />
          <span>Subscription inactive or expired</span>
        </div>
      )}

      {/* Usage Stats */}
      {isActive && (
        <div className="space-y-2">
          {/* Transactions */}
          {limits.maxTransactionsPerMonth !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Transactions</span>
                <span
                  className={cn(
                    'font-medium',
                    transactionUsage > 90
                      ? 'text-destructive'
                      : transactionUsage > 80
                        ? 'text-warning'
                        : 'text-muted-foreground',
                  )}
                >
                  {usage.transactionsCount} / {limits.maxTransactionsPerMonth}
                </span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all',
                    transactionUsage > 90
                      ? 'bg-destructive/10'
                      : transactionUsage > 80
                        ? 'bg-warning'
                        : 'bg-primary',
                  )}
                  style={{ width: `${Math.min(transactionUsage, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Accounts */}
          {limits.maxAccounts !== null && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Accounts</span>
                <span
                  className={cn(
                    'font-medium',
                    accountUsage > 90
                      ? 'text-destructive'
                      : accountUsage > 80
                        ? 'text-warning'
                        : 'text-muted-foreground',
                  )}
                >
                  {usage.accountsCount} / {limits.maxAccounts}
                </span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all',
                    accountUsage > 90
                      ? 'bg-destructive/10'
                      : accountUsage > 80
                        ? 'bg-warning'
                        : 'bg-primary',
                  )}
                  style={{ width: `${Math.min(accountUsage, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Unlimited indicator */}
          {limits.maxTransactionsPerMonth === null && (
            <div className="text-xs text-muted-foreground">Unlimited usage</div>
          )}
        </div>
      )}
    </div>
  );
}
