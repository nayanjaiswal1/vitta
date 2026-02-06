import api from '@/services/api';
import type {
  Household,
  HouseholdMembership,
  HouseholdInvitation,
  SpendingLimit,
  Allowance,
  TransactionPrivacyRule,
  HouseholdSummary,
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

// Households
export const getHouseholds = async (): Promise<Household[]> => {
  const response = await api.get('/households');
  return response.data;
};

export const getHousehold = async (id: string): Promise<Household> => {
  const response = await api.get(`/households/${id}`);
  return response.data;
};

export const createHousehold = async (
  data: CreateHouseholdDto
): Promise<Household> => {
  const response = await api.post('/households', data);
  return response.data;
};

export const updateHousehold = async (
  id: string,
  data: UpdateHouseholdDto
): Promise<Household> => {
  const response = await api.patch(`/households/${id}`, data);
  return response.data;
};

export const deleteHousehold = async (id: string): Promise<void> => {
  await api.delete(`/households/${id}`);
};

export const transferOwnership = async (
  id: string,
  newOwnerId: string
): Promise<Household> => {
  const response = await api.post(`/households/${id}/transfer`, { newOwnerId });
  return response.data;
};

export const getHouseholdSummary = async (
  id: string
): Promise<HouseholdSummary> => {
  const response = await api.get(`/households/${id}/summary`);
  return response.data;
};

// Members
export const getMembers = async (
  householdId: string
): Promise<HouseholdMembership[]> => {
  const response = await api.get(`/households/${householdId}/members`);
  return response.data;
};

export const getMember = async (
  householdId: string,
  memberId: string
): Promise<HouseholdMembership> => {
  const response = await api.get(
    `/households/${householdId}/members/${memberId}`
  );
  return response.data;
};

export const updateMemberRole = async (
  householdId: string,
  memberId: string,
  data: UpdateMemberRoleDto
): Promise<HouseholdMembership> => {
  const response = await api.patch(
    `/households/${householdId}/members/${memberId}`,
    data
  );
  return response.data;
};

export const removeMember = async (
  householdId: string,
  memberId: string
): Promise<void> => {
  await api.delete(`/households/${householdId}/members/${memberId}`);
};

export const leaveHousehold = async (householdId: string): Promise<void> => {
  await api.post(`/households/${householdId}/members/leave`);
};

export const suspendMember = async (
  householdId: string,
  memberId: string,
  suspendedUntil?: string
): Promise<HouseholdMembership> => {
  const response = await api.patch(
    `/households/${householdId}/members/${memberId}/suspend`,
    { suspendedUntil }
  );
  return response.data;
};

export const unsuspendMember = async (
  householdId: string,
  memberId: string
): Promise<HouseholdMembership> => {
  const response = await api.patch(
    `/households/${householdId}/members/${memberId}/unsuspend`
  );
  return response.data;
};

// Invitations
export const getInvitations = async (
  householdId: string
): Promise<HouseholdInvitation[]> => {
  const response = await api.get(`/households/${householdId}/invitations`);
  return response.data;
};

export const createInvitation = async (
  householdId: string,
  data: CreateInvitationDto
): Promise<HouseholdInvitation> => {
  const response = await api.post(
    `/households/${householdId}/invitations`,
    data
  );
  return response.data;
};

export const revokeInvitation = async (
  householdId: string,
  invitationId: string
): Promise<void> => {
  await api.delete(`/households/${householdId}/invitations/${invitationId}`);
};

export const getInvitationByToken = async (
  token: string
): Promise<HouseholdInvitation> => {
  const response = await api.get(`/invitations/${token}`);
  return response.data;
};

export const acceptInvitation = async (
  token: string
): Promise<HouseholdMembership> => {
  const response = await api.post(`/invitations/${token}/accept`);
  return response.data;
};

// Spending Limits
export const getSpendingLimits = async (
  householdId: string
): Promise<SpendingLimit[]> => {
  const response = await api.get(`/households/${householdId}/spending-limits`);
  return response.data;
};

export const getSpendingLimit = async (
  householdId: string,
  limitId: string
): Promise<SpendingLimit> => {
  const response = await api.get(
    `/households/${householdId}/spending-limits/${limitId}`
  );
  return response.data;
};

export const createSpendingLimit = async (
  householdId: string,
  data: CreateSpendingLimitDto
): Promise<SpendingLimit> => {
  const response = await api.post(
    `/households/${householdId}/spending-limits`,
    data
  );
  return response.data;
};

export const updateSpendingLimit = async (
  householdId: string,
  limitId: string,
  data: UpdateSpendingLimitDto
): Promise<SpendingLimit> => {
  const response = await api.patch(
    `/households/${householdId}/spending-limits/${limitId}`,
    data
  );
  return response.data;
};

export const deleteSpendingLimit = async (
  householdId: string,
  limitId: string
): Promise<void> => {
  await api.delete(`/households/${householdId}/spending-limits/${limitId}`);
};

export const getSpendingLimitStatus = async (
  householdId: string,
  limitId: string
): Promise<{ currentSpend: number; limit: SpendingLimit; percentage: number }> => {
  const response = await api.get(
    `/households/${householdId}/spending-limits/${limitId}/status`
  );
  return response.data;
};

// Allowances
export const getAllowances = async (
  householdId: string
): Promise<Allowance[]> => {
  const response = await api.get(`/households/${householdId}/allowances`);
  return response.data;
};

export const getAllowance = async (
  householdId: string,
  allowanceId: string
): Promise<Allowance> => {
  const response = await api.get(
    `/households/${householdId}/allowances/${allowanceId}`
  );
  return response.data;
};

export const createAllowance = async (
  householdId: string,
  data: CreateAllowanceDto
): Promise<Allowance> => {
  const response = await api.post(
    `/households/${householdId}/allowances`,
    data
  );
  return response.data;
};

export const updateAllowance = async (
  householdId: string,
  allowanceId: string,
  data: UpdateAllowanceDto
): Promise<Allowance> => {
  const response = await api.patch(
    `/households/${householdId}/allowances/${allowanceId}`,
    data
  );
  return response.data;
};

export const deleteAllowance = async (
  householdId: string,
  allowanceId: string
): Promise<void> => {
  await api.delete(`/households/${householdId}/allowances/${allowanceId}`);
};

// Privacy Rules
export const getPrivacyRules = async (
  householdId: string
): Promise<TransactionPrivacyRule[]> => {
  const response = await api.get(`/households/${householdId}/privacy-rules`);
  return response.data;
};

export const createPrivacyRule = async (
  householdId: string,
  data: CreatePrivacyRuleDto
): Promise<TransactionPrivacyRule> => {
  const response = await api.post(
    `/households/${householdId}/privacy-rules`,
    data
  );
  return response.data;
};

export const updatePrivacyRule = async (
  householdId: string,
  ruleId: string,
  data: UpdatePrivacyRuleDto
): Promise<TransactionPrivacyRule> => {
  const response = await api.patch(
    `/households/${householdId}/privacy-rules/${ruleId}`,
    data
  );
  return response.data;
};

export const deletePrivacyRule = async (
  householdId: string,
  ruleId: string
): Promise<void> => {
  await api.delete(`/households/${householdId}/privacy-rules/${ruleId}`);
};
