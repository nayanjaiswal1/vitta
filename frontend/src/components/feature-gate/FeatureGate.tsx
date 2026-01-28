import { ReactNode } from 'react';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { FeatureFlag } from '@/config/subscription-config';
import { UpgradePrompt } from './UpgradePrompt';

interface FeatureGateProps {
  feature: FeatureFlag;
  children: ReactNode;
  fallback?: ReactNode;
  showUpgradePrompt?: boolean;
  redirectOnBlock?: boolean;
}

/**
 * FeatureGate Component
 * Conditionally renders children based on backend-provided feature access
 * 100% driven by backend - no frontend role checks
 */
export function FeatureGate({
  feature,
  children,
  fallback,
  showUpgradePrompt = true,
  redirectOnBlock = false,
}: FeatureGateProps) {
  const { hasAccess, requiredTier } = useFeatureAccess(feature);

  // Backend determines access via allowedFeatures array
  if (hasAccess) {
    return <>{children}</>;
  }

  // If redirect is enabled, handle navigation (would integrate with react-router)
  if (redirectOnBlock) {
    // Could redirect to pricing page or show modal
    // For now, just show the upgrade prompt
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (showUpgradePrompt) {
    return <UpgradePrompt feature={feature} requiredTier={requiredTier} />;
  }

  return null;
}
