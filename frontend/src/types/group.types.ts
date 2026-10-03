/**
 * Group and Household Types
 * Consolidated single source of truth for group, household, and related types
 * Re-exports core types from shared/types and local feature definitions
 */

// ==================== Re-exports from shared types ====================

import type { GroupMember } from '@shared/types/entities';

export type {
  Group,
  GroupMember,
  GroupMemberRole,
  GroupTransaction,
  GroupTransactionSplit,
} from '@shared/types/entities';

// ==================== Household Enums ====================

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

// ==================== Group API Types ====================

export interface GroupWithMembers {
  id: string;
  name: string;
  description?: string;
  icon?: string | null;
  color?: string | null;
  currency?: string;
  isActive?: boolean;
  createdBy: string;
  /** 'one_to_one' is a ledger with a single person — shown as that person, never as a group. */
  type?: 'one_to_one' | 'group' | 'trip' | 'household';
  members: GroupMember[];
  createdAt?: string;
  updatedAt?: string;
  /** Splitwise group id when pulled in via Splitwise sync; read-only in the FMS UI when set. */
  splitwiseId?: string | null;
}

export interface AddMemberResponse {
  id: string;
  members: GroupMember[];
}

export interface GroupsFilters {
  search?: string;
  limit?: number;
  offset?: number;
  /** Order most-recently-used-in-an-expense first, instead of default order. */
  sortByRecent?: boolean;
}

// ==================== Household Types ====================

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

// ==================== Member Interface (Consolidated) ====================

export interface Member {
  id: string;
  userId?: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
  isExternalContact?: boolean;
  externalName?: string;
}

// ==================== Spending Limit Types ====================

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

// ==================== Allowance Types ====================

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

// ==================== Privacy Rule Types ====================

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

// ==================== Shared Expense Types ====================

export enum SharedExpenseType {
  PERSONAL_DEBT = 'personal_debt',
  GROUP_EXPENSE = 'group_expense',
  TRIP = 'trip',
  HOUSEHOLD = 'household',
}

export enum DebtDirection {
  LEND = 'lend',
  BORROW = 'borrow',
}

export enum ParticipantRole {
  OWNER = 'owner',
  ADMIN = 'admin',
  MEMBER = 'member',
}

export enum SplitType {
  EQUAL = 'equal',
  CUSTOM = 'custom',
  PERCENTAGE = 'percentage',
  SHARES = 'shares',
  FULL = 'full',
}

export interface SharedExpenseGroup {
  id: string;
  name: string;
  description?: string;
  type: SharedExpenseType;
  isOneToOne: boolean;
  participantCount: number;
  otherPersonName?: string;
  otherPersonEmail?: string;
  otherPersonPhone?: string;
  debtDirection?: DebtDirection;
  icon?: string;
  color?: string;
  currency: string;
  isActive: boolean;
  createdBy: string;
  participants?: SharedExpenseParticipant[];
  transactions?: SharedExpenseTransaction[];
  createdAt: string;
  updatedAt: string;
}

export interface SharedExpenseParticipant {
  id: string;
  groupId: string;
  userId?: string;
  participantName?: string;
  participantEmail?: string;
  role: ParticipantRole;
  balance: number;
  isActive: boolean;
  user?: any;
}

export interface SharedExpenseTransaction {
  id: string;
  description: string;
  amount: number;
  date: string;
  currency: string;
  paidBy: string;
  splitType: SplitType;
  splits: Record<string, number>;
  notes?: string;
  attachments?: string[];
  categoryId?: string;
  category?: any;
  groupId: string;
  isSettlement: boolean;
  createdBy: string;
  createdAt: string;
}

export interface SharedExpenseDisplayData extends SharedExpenseGroup {
  displayName: string;
  displaySubtitle: string;
  iconType: 'person' | 'group';
  iconColor: string;
  sortKey: string;
}

// ==================== DTOs ====================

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

export interface CreatePersonalDebtDto {
  description: string;
  amount: number;
  date: string;
  otherPersonName: string;
  otherPersonEmail?: string;
  otherPersonPhone?: string;
  debtDirection: DebtDirection;
  currency?: string;
  notes?: string;
  categoryId?: string;
}

export interface CreateGroupExpenseDto {
  name: string;
  description?: string;
  type: SharedExpenseType;
  icon?: string;
  color?: string;
  currency?: string;
  participantUserIds?: string[];
  participantEmails?: string[];
}

export interface AddTransactionDto {
  description: string;
  amount: number;
  date: string;
  paidBy: string;
  splitType: SplitType;
  splits?: Record<string, number>;
  notes?: string;
  categoryId?: string;
}
