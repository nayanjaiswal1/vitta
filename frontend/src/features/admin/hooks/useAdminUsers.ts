import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { adminApi } from '@services/api';
import { SubscriptionTier } from '@/config/subscription-config';

export const useAdminUsers = (page: number) => {
  return useQuery({
    queryKey: ['admin-users', page],
    queryFn: () => adminApi.getUsers({ page, limit: 20 }),
  });
};

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      adminApi.updateUserRole(userId, role),
    onSuccess: () => {
      toast.success('User role updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update user role');
    },
  });
};

export const useUpdateSubscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      tier,
      featureOverrides,
    }: {
      userId: string;
      tier: SubscriptionTier;
      featureOverrides: Record<string, boolean>;
    }) => adminApi.updateUserSubscription(userId, tier, featureOverrides),
    onSuccess: () => {
      toast.success('Subscription updated successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update subscription');
    },
  });
};

export const useSuspendUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, suspend }: { userId: string; suspend: boolean }) =>
      adminApi.suspendUser(userId, suspend),
    onSuccess: (_, variables) => {
      toast.success(
        variables.suspend ? 'User suspended successfully' : 'User unsuspended successfully',
      );
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update user status');
    },
  });
};
