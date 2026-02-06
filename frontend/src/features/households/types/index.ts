// Household Types
export enum HouseholdRole {
  OWNER = 'OWNER',
  CO_ADMIN = 'CO_ADMIN',
  ADULT_MEMBER = 'ADULT_MEMBER',
  TEEN = 'TEEN',
  CHILD = 'CHILD',
  GUEST = 'GUEST',
}

export enum InvitationStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  EXPIRED = 'EXPIRED',
  REVOKED = 'REVOKED',
}

export enum SpendingLimitPeriod {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
  CUSTOM = 'CUSTOM',
}

export enum SpendingLimitEnforcement {
  HARD = 'HARD',
  SOFT = 'SOFT',
  ALERT_ONLY = 'ALERT_ONLY',
}

export enum AllowanceFrequency {
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  BIWEEKLY = 'BIWEEKLY',
  MONTHLY = 'MONTHLY',
}

export enum PrivacyRuleType {
  HIDE_AMOUNT = 'HIDE_AMOUNT',
  HIDE_DESCRIPTION = 'HIDE_DESCRIPTION',
  HIDE_CATEGORY = 'HIDE_CATEGORY',
  HIDE_COMPLETELY = 'HIDE_COMPLETELY',
}

export interface Household {
  id: string;
  name: string;
  description?: string;
  currency: string;
  timezone: string;
  maxMembers: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface HouseholdMembership {
  id: string;
  householdId: string;
  userId: string;
  role: HouseholdRole;
  permissions: string[];
  joinedAt: string;
  isSuspended: boolean;
  suspendedAt?: string;
  suspendedUntil?: string;
  guestExpiresAt?: string;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface HouseholdInvitation {
  id: string;
  householdId: string;
  invitedEmail: string;
  invitedRole: HouseholdRole;
  token: string;
  status: InvitationStatus;
  expiresAt: string;
  createdAt: string;
  invitedBy?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
  household?: Household;
}

export interface SpendingLimit {
  id: string;
  householdId: string;
  name: string;
  description?: string;
  amount: number;
  period: SpendingLimitPeriod;
  enforcement: SpendingLimitEnforcement;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  accountId?: string;
  memberId?: string;
  notifyAt: number[];
  isActive: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface Allowance {
  id: string;
  householdId: string;
  recipientId: string;
  name: string;
  description?: string;
  amount: number;
  frequency: AllowanceFrequency;
  startDate: string;
  endDate?: string;
  nextPaymentDate: string;
  autoCreateTransaction: boolean;
  payoutAccountId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  recipient?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
  };
}

export interface TransactionPrivacyRule {
  id: string;
  householdId: string;
  createdById: string;
  transactionId?: string;
  ruleType: PrivacyRuleType;
  hiddenFrom: string[];
  conditions?: Record<string, any>;
  priority: number;
  createdAt: string;
  updatedAt: string;
}

export interface HouseholdSummary {
  household: Household;
  totalMembers: number;
  activeMembers: number;
  totalAccounts: number;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  activeSpendingLimits: number;
  activeAllowances: number;
}

// DTOs
export interface CreateHouseholdDto {
  name: string;
  description?: string;
  currency?: string;
  timezone?: string;
  maxMembers?: number;
}

export interface UpdateHouseholdDto {
  name?: string;
  description?: string;
  currency?: string;
  timezone?: string;
  maxMembers?: number;
  isActive?: boolean;
}

export interface CreateInvitationDto {
  invitedEmail: string;
  invitedRole: HouseholdRole;
  expiresInDays?: number;
}

export interface CreateSpendingLimitDto {
  name: string;
  description?: string;
  amount: number;
  period: SpendingLimitPeriod;
  enforcement: SpendingLimitEnforcement;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  accountId?: string;
  memberId?: string;
  notifyAt?: number[];
}

export interface UpdateSpendingLimitDto {
  name?: string;
  description?: string;
  amount?: number;
  period?: SpendingLimitPeriod;
  enforcement?: SpendingLimitEnforcement;
  startDate?: string;
  endDate?: string;
  categoryId?: string;
  accountId?: string;
  memberId?: string;
  notifyAt?: number[];
  isActive?: boolean;
}

export interface CreateAllowanceDto {
  recipientId: string;
  name: string;
  description?: string;
  amount: number;
  frequency: AllowanceFrequency;
  startDate: string;
  endDate?: string;
  autoCreateTransaction?: boolean;
  payoutAccountId?: string;
}

export interface UpdateAllowanceDto {
  name?: string;
  description?: string;
  amount?: number;
  frequency?: AllowanceFrequency;
  startDate?: string;
  endDate?: string;
  autoCreateTransaction?: boolean;
  payoutAccountId?: string;
  isActive?: boolean;
}

export interface CreatePrivacyRuleDto {
  transactionId?: string;
  ruleType: PrivacyRuleType;
  hiddenFrom: string[];
  conditions?: Record<string, any>;
  priority?: number;
}

export interface UpdatePrivacyRuleDto {
  ruleType?: PrivacyRuleType;
  hiddenFrom?: string[];
  conditions?: Record<string, any>;
  priority?: number;
}

export interface UpdateMemberRoleDto {
  role: HouseholdRole;
  permissions?: string[];
  guestExpiresAt?: string;
}
