import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { subscriptionApi } from '@/services/subscriptionApi';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStore } from '@/stores/subscriptionStore';
import { SubscriptionData } from '@/types/settings.types';

/**
 * Hook to sync subscription data with backend
 * Automatically fetches and updates subscription state
 */
export function useSubscriptionSync() {
  const { setSubscription, setUsage } = useSubscriptionStore();

  // One request carries the subscription and its usage counts (backend: ?include=usage).
  const { data: subscriptionData, isLoading } = useQuery({
    queryKey: queryKeys.subscription.current(),
    queryFn: subscriptionApi.getCurrent,
    staleTime: 1000 * 60 * 2,
    refetchInterval: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });
  const usageData = subscriptionData?.usage;

  // Sync subscription data to store
  useEffect(() => {
    if (subscriptionData) {
      // Map backend status values to store status type
      // SubscriptionResponse uses 'trial'/'cancelled'; store uses 'trialing'/'canceled'
      const rawStatus = subscriptionData.status;
      const status: SubscriptionData['status'] =
        rawStatus === 'trial'
          ? 'trialing'
          : rawStatus === 'cancelled'
            ? 'canceled'
            : (rawStatus as SubscriptionData['status']);

      setSubscription({
        tier: subscriptionData.tier,
        status,
        startDate: subscriptionData.startDate || subscriptionData.currentPeriodStart,
        endDate: subscriptionData.endDate || subscriptionData.currentPeriodEnd,
        trialEndsAt: subscriptionData.trialEndsAt,
        features: subscriptionData.features || [],
        // Backend limits might not match our frontend limits structure
        // We'll use the frontend FEATURE_LIMITS as source of truth
      });
    }
  }, [subscriptionData, setSubscription]);

  // Sync usage data to store
  useEffect(() => {
    if (usageData) {
      setUsage({
        transactionsCount: usageData.transactionsCount,
        accountsCount: usageData.accountsCount,
        categoriesCount: usageData.categoriesCount,
        budgetsCount: usageData.budgetsCount,
      });
    }
  }, [usageData, setUsage]);

  return { isLoading };
}
