/**
 * Shared Expense Types - Re-exports
 * All shared expense types have been consolidated into @/types/group.types
 * This file re-exports them for backward compatibility
 */

export type {
  SharedExpenseGroup,
  SharedExpenseParticipant,
  SharedExpenseTransaction,
  SharedExpenseDisplayData,
  CreatePersonalDebtDto,
  CreateGroupExpenseDto,
  AddTransactionDto,
} from '@/types/group.types';

export { SharedExpenseType, DebtDirection, ParticipantRole, SplitType } from '@/types/group.types';
