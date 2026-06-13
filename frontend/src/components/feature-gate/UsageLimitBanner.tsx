import { AlertTriangle, TrendingUp } from 'lucide-react';
import { useSubscriptionStatus } from '@/hooks/useFeatureAccess';
import { TierLimits } from '@/types/settings.types';
import { Button } from '@/design-system';
import { HStack } from '@/components/ui/Stack';

interface UsageLimitBannerProps {
  resource: keyof TierLimits;
  onUpgrade?: () => void;
}

/**
 * UsageLimitBanner Component
 * Shows usage warnings when approaching limits
 */
export function UsageLimitBanner({ resource, onUpgrade }: UsageLimitBannerProps) {
  const { limitStatus } = useSubscriptionStatus();

  const status = limitStatus[resource];
  const limit = status?.limit;
  const current = status?.current || 0;
  const remaining = status?.remaining;
  const percentage = status?.percentage || 0;

  // Don't show for unlimited resources
  if (limit === null) {
    return null;
  }

  // Only show when at 80% or above
  if (percentage < 80) {
    return null;
  }

  const isAtLimit = remaining === 0;
  const isNearLimit = percentage >= 90;

  // Get a friendly name for the resource
  const getFriendlyName = (key: keyof TierLimits): string => {
    const nameMap: Partial<Record<keyof TierLimits, string>> = {
      maxTransactionsPerMonth: 'monthly transactions',
      maxAccounts: 'accounts',
      maxBudgets: 'budgets',
      maxCategories: 'categories',
      maxReportsPerMonth: 'monthly reports',
      maxStorageGB: 'storage (GB)',
    };
    return nameMap[key] || key.replace(/^max/, '').toLowerCase();
  };

  const resourceName = getFriendlyName(resource);

  return (
    <div
      className={`rounded-lg border p-4 ${
        isAtLimit
          ? 'border-destructive bg-destructive/5'
          : isNearLimit
            ? 'border-warning bg-warning/10'
            : 'border-yellow-500 bg-warning/10'
      }`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle
          className={`h-5 w-5 mt-0.5 ${
            isAtLimit ? 'text-destructive' : isNearLimit ? 'text-warning' : 'text-warning'
          }`}
        />
        <div className="flex-1">
          <h4 className="font-semibold text-foreground mb-1">
            {isAtLimit ? 'Limit Reached' : 'Approaching Limit'}
          </h4>
          <p className="text-sm text-muted-foreground mb-3">
            {isAtLimit
              ? `You've reached your ${resourceName} limit of ${limit}.`
              : `You've used ${current} of ${limit} ${resourceName} (${percentage.toFixed(0)}%). `}
            {remaining && remaining > 0
              ? `You have ${remaining} remaining.`
              : 'Upgrade your plan to add more.'}
          </p>
          {isAtLimit && (
            <Button size="sm" onClick={onUpgrade || (() => (window.location.href = '/pricing'))}>
              <TrendingUp className="mr-2 h-4 w-4" />
              Upgrade Plan
            </Button>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {!isAtLimit && (
        <div className="mt-3 h-2 bg-muted/10 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all ${isNearLimit ? 'bg-warning' : 'bg-warning/10'}`}
            style={{ width: `${Math.min(percentage, 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
