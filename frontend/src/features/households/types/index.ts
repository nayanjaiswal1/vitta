/**
 * Household Types - Re-exports
 * All household-related types have been consolidated into @/types/group.types
 * This file re-exports them for backward compatibility
 */

export type {
  Household,
  HouseholdMembership,
  HouseholdInvitation,
  HouseholdSummary,
  SpendingLimit,
  Allowance,
  TransactionPrivacyRule,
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
} from '@/types/group.types';

export {
  HouseholdRole,
  InvitationStatus,
  SpendingLimitPeriod,
  SpendingLimitEnforcement,
  AllowanceFrequency,
  PrivacyRuleType,
} from '@/types/group.types';
