import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import * as householdsApi from '../api/households.api';
import type {
  CreateHouseholdDto,
  UpdateHouseholdDto,
  CreateInvitationDto,
  CreateSpendingLimitDto,
  UpdateSpendingLimitDto,
  CreateAllowanceDto,
  UpdateAllowanceDto,
  CreatePrivacyRuleDto,
  UpdatePrivacyRuleDto,
  UpdateMemberRoleDto,
} from '../types';

// Query keys
export const householdKeys = {
  all: ['households'] as const,
  lists: () => [...householdKeys.all, 'list'] as const,
  list: (filters?: any) => [...householdKeys.lists(), { filters }] as const,
  details: () => [...householdKeys.all, 'detail'] as const,
  detail: (id: string) => [...householdKeys.details(), id] as const,
  summary: (id: string) => [...householdKeys.detail(id), 'summary'] as const,
  members: (id: string) => [...householdKeys.detail(id), 'members'] as const,
  invitations: (id: string) => [...householdKeys.detail(id), 'invitations'] as const,
  spendingLimits: (id: string) => [...householdKeys.detail(id), 'spending-limits'] as const,
  allowances: (id: string) => [...householdKeys.detail(id), 'allowances'] as const,
  privacyRules: (id: string) => [...householdKeys.detail(id), 'privacy-rules'] as const,
};

// Households
export const useHouseholds = () => {
  return useQuery({
    queryKey: householdKeys.lists(),
    queryFn: householdsApi.getHouseholds,
  });
};

export const useHousehold = (id: string) => {
  return useQuery({
    queryKey: householdKeys.detail(id),
    queryFn: () => householdsApi.getHousehold(id),
    enabled: !!id,
  });
};

export const useHouseholdSummary = (id: string) => {
  return useQuery({
    queryKey: householdKeys.summary(id),
    queryFn: () => householdsApi.getHouseholdSummary(id),
    enabled: !!id,
  });
};

export const useCreateHousehold = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateHouseholdDto) => householdsApi.createHousehold(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.lists() });
      toast.success('Household created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create household');
    },
  });
};

export const useUpdateHousehold = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: UpdateHouseholdDto) => householdsApi.updateHousehold(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: householdKeys.lists() });
      toast.success('Household updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update household');
    },
  });
};

export const useDeleteHousehold = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => householdsApi.deleteHousehold(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.lists() });
      toast.success('Household deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete household');
    },
  });
};

export const useTransferOwnership = (id: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (newOwnerId: string) => householdsApi.transferOwnership(id, newOwnerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: householdKeys.members(id) });
      toast.success('Ownership transferred successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to transfer ownership');
    },
  });
};

// Members
export const useMembers = (householdId: string) => {
  return useQuery({
    queryKey: householdKeys.members(householdId),
    queryFn: () => householdsApi.getMembers(householdId),
    enabled: !!householdId,
  });
};

export const useUpdateMemberRole = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberId, data }: { memberId: string; data: UpdateMemberRoleDto }) =>
      householdsApi.updateMemberRole(householdId, memberId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.members(householdId) });
      toast.success('Member role updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update member role');
    },
  });
};

export const useRemoveMember = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: string) => householdsApi.removeMember(householdId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.members(householdId) });
      queryClient.invalidateQueries({ queryKey: householdKeys.summary(householdId) });
      toast.success('Member removed successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to remove member');
    },
  });
};

export const useLeaveHousehold = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (householdId: string) => householdsApi.leaveHousehold(householdId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.lists() });
      toast.success('Left household successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to leave household');
    },
  });
};

export const useSuspendMember = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ memberId, suspendedUntil }: { memberId: string; suspendedUntil?: string }) =>
      householdsApi.suspendMember(householdId, memberId, suspendedUntil),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.members(householdId) });
      toast.success('Member suspended successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to suspend member');
    },
  });
};

export const useUnsuspendMember = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: string) => householdsApi.unsuspendMember(householdId, memberId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.members(householdId) });
      toast.success('Member unsuspended successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to unsuspend member');
    },
  });
};

// Invitations
export const useInvitations = (householdId: string) => {
  return useQuery({
    queryKey: householdKeys.invitations(householdId),
    queryFn: () => householdsApi.getInvitations(householdId),
    enabled: !!householdId,
  });
};

export const useCreateInvitation = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInvitationDto) =>
      householdsApi.createInvitation(householdId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.invitations(householdId) });
      toast.success('Invitation sent successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to send invitation');
    },
  });
};

export const useRevokeInvitation = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (invitationId: string) =>
      householdsApi.revokeInvitation(householdId, invitationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.invitations(householdId) });
      toast.success('Invitation revoked successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to revoke invitation');
    },
  });
};

export const useInvitationByToken = (token: string) => {
  return useQuery({
    queryKey: ['invitation', token],
    queryFn: () => householdsApi.getInvitationByToken(token),
    enabled: !!token,
  });
};

export const useAcceptInvitation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (token: string) => householdsApi.acceptInvitation(token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.lists() });
      toast.success('Invitation accepted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to accept invitation');
    },
  });
};

// Spending Limits
export const useSpendingLimits = (householdId: string) => {
  return useQuery({
    queryKey: householdKeys.spendingLimits(householdId),
    queryFn: () => householdsApi.getSpendingLimits(householdId),
    enabled: !!householdId,
  });
};

export const useCreateSpendingLimit = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateSpendingLimitDto) =>
      householdsApi.createSpendingLimit(householdId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.spendingLimits(householdId) });
      toast.success('Spending limit created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create spending limit');
    },
  });
};

export const useUpdateSpendingLimit = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ limitId, data }: { limitId: string; data: UpdateSpendingLimitDto }) =>
      householdsApi.updateSpendingLimit(householdId, limitId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.spendingLimits(householdId) });
      toast.success('Spending limit updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update spending limit');
    },
  });
};

export const useDeleteSpendingLimit = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (limitId: string) =>
      householdsApi.deleteSpendingLimit(householdId, limitId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.spendingLimits(householdId) });
      toast.success('Spending limit deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete spending limit');
    },
  });
};

// Allowances
export const useAllowances = (householdId: string) => {
  return useQuery({
    queryKey: householdKeys.allowances(householdId),
    queryFn: () => householdsApi.getAllowances(householdId),
    enabled: !!householdId,
  });
};

export const useCreateAllowance = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateAllowanceDto) =>
      householdsApi.createAllowance(householdId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.allowances(householdId) });
      toast.success('Allowance created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create allowance');
    },
  });
};

export const useUpdateAllowance = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ allowanceId, data }: { allowanceId: string; data: UpdateAllowanceDto }) =>
      householdsApi.updateAllowance(householdId, allowanceId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.allowances(householdId) });
      toast.success('Allowance updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update allowance');
    },
  });
};

export const useDeleteAllowance = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (allowanceId: string) =>
      householdsApi.deleteAllowance(householdId, allowanceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.allowances(householdId) });
      toast.success('Allowance deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete allowance');
    },
  });
};

// Privacy Rules
export const usePrivacyRules = (householdId: string) => {
  return useQuery({
    queryKey: householdKeys.privacyRules(householdId),
    queryFn: () => householdsApi.getPrivacyRules(householdId),
    enabled: !!householdId,
  });
};

export const useCreatePrivacyRule = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePrivacyRuleDto) =>
      householdsApi.createPrivacyRule(householdId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.privacyRules(householdId) });
      toast.success('Privacy rule created successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to create privacy rule');
    },
  });
};

export const useUpdatePrivacyRule = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId, data }: { ruleId: string; data: UpdatePrivacyRuleDto }) =>
      householdsApi.updatePrivacyRule(householdId, ruleId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.privacyRules(householdId) });
      toast.success('Privacy rule updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update privacy rule');
    },
  });
};

export const useDeletePrivacyRule = (householdId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ruleId: string) =>
      householdsApi.deletePrivacyRule(householdId, ruleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: householdKeys.privacyRules(householdId) });
      toast.success('Privacy rule deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete privacy rule');
    },
  });
};
