import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import api from '@/services/api';
import { SubscriptionTier } from '@/config/subscription-config';

export const useAdminUsers = (page: number) => {
  return useQuery({
    queryKey: ['admin-users', page],
    queryFn: async () => {
      const response = await api.get(`/admin/users?page=${page}&limit=20`);
      return response.data;
    },
  });
};

export const useUpdateUserRole = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const response = await api.patch(`/admin/users/${userId}/role`, { role });
      return response.data;
    },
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
    mutationFn: async ({
      userId,
      tier,
      featureOverrides,
    }: {
      userId: string;
      tier: SubscriptionTier;
      featureOverrides: Record<string, boolean>;
    }) => {
      const response = await api.patch(`/admin/users/${userId}/subscription`, {
        tier,
        featureOverrides,
      });
      return response.data;
    },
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
    mutationFn: async ({ userId, suspend }: { userId: string; suspend: boolean }) => {
      const response = await api.post(`/admin/users/${userId}/suspend`, { suspended: suspend });
      return response.data;
    },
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
