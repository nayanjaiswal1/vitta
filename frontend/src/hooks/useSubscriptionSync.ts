import { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionApi } from '@/services/subscriptionApi';
import { queryKeys } from '@/lib/queryKeys';
import { useSubscriptionStore } from '@/stores/subscriptionStore';
import { SubscriptionTier, SubscriptionData } from '@/types/settings.types';

/**
 * Hook to sync subscription data with backend
 * Automatically fetches and updates subscription state
 */
export function useSubscriptionSync() {
  const { setSubscription, setUsage } = useSubscriptionStore();
  const queryClient = useQueryClient();

  // Fetch subscription data
  const { data: subscriptionData, isLoading: isLoadingSubscription } = useQuery({
    queryKey: queryKeys.subscription.current(),
    queryFn: subscriptionApi.getCurrent,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchOnWindowFocus: true,
  });

  // Fetch usage data
  const { data: usageData, isLoading: isLoadingUsage } = useQuery({
    queryKey: queryKeys.subscription.usage(),
    queryFn: subscriptionApi.getUsage,
    staleTime: 1000 * 60 * 2, // 2 minutes
    refetchInterval: 1000 * 60 * 5, // Refetch every 5 minutes
  });

  // Upgrade mutation
  const upgradeMutation = useMutation({
    mutationFn: ({
      tier,
      billingCycle,
    }: {
      tier: SubscriptionTier;
      billingCycle?: 'monthly' | 'yearly';
    }) => subscriptionApi.upgrade(tier, billingCycle),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.current() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.usage() });
    },
  });

  // Downgrade mutation
  const downgradeMutation = useMutation({
    mutationFn: (tier: SubscriptionTier) => subscriptionApi.downgrade(tier),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.current() });
    },
  });

  // Cancel mutation
  const cancelMutation = useMutation({
    mutationFn: subscriptionApi.cancel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.current() });
    },
  });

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

  return {
    subscription: subscriptionData,
    usage: usageData,
    isLoading: isLoadingSubscription || isLoadingUsage,
    upgrade: upgradeMutation.mutate,
    downgrade: downgradeMutation.mutate,
    cancel: cancelMutation.mutate,
    isUpgrading: upgradeMutation.isPending,
    isDowngrading: downgradeMutation.isPending,
    isCancelling: cancelMutation.isPending,
  };
}

/**
 * Hook to manage addons
 */
export function useAddons() {
  const queryClient = useQueryClient();

  const { data: addons, isLoading } = useQuery({
    queryKey: queryKeys.subscription.addons(),
    queryFn: subscriptionApi.getAddons,
  });

  const purchaseMutation = useMutation({
    mutationFn: (addonId: string) => subscriptionApi.purchaseAddon(addonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.current() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.addons() });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (addonId: string) => subscriptionApi.removeAddon(addonId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.current() });
      queryClient.invalidateQueries({ queryKey: queryKeys.subscription.addons() });
    },
  });

  return {
    addons,
    isLoading,
    purchase: purchaseMutation.mutate,
    remove: removeMutation.mutate,
    isPurchasing: purchaseMutation.isPending,
    isRemoving: removeMutation.isPending,
  };
}
