/**
 * Central export for all type definitions
 * Import types from here instead of individual files
 */

// Local types (imports shared entities for base types)
export * from './entities';
export * from './api.types';
export * from './budget.types';
export * from './settings.types';
export * from './group.types';
export * from './common.types'; // UI, filter, export, and utility types
export * from './chat.types';
export * from './auth.types';
export * from './transaction.types'; // Consolidated transaction-related types
export * from './menu.types'; // Menu system types
export * from './a11y.types'; // Accessibility component types
export * from './component.types'; // Reusable component prop types
export * from './context.types'; // Context provider types

// Feature-specific types
// Note: insights.types and api.types both export FinancialHealth and InsightsResponse
// Preferring api.types versions to avoid conflicts
// export * from '../features/insights/types/insights.types';
export * from '../features/reports/types/index';
export * from '../features/admin/types/index';
export * from '../features/shared-expenses/types/index';

// Re-export shared types for convenience
// Note: Investment is already re-exported from ./entities
export type { Transaction, Category, Account, Budget, Tag, User } from '@shared/types';

// ---- Explicit re-exports to resolve barrel ambiguity ----
// Several sub-modules re-export the same entity/common types (e.g. api.types
// re-exports from entities/common.types), so a name arrives via multiple
// `export *` paths. An explicit named re-export overrides the wildcard and
// picks the canonical source, clearing the TS2308 ambiguity errors.
export type {
  Investment,
  PaginatedResponse,
  BudgetPeriod,
  Notification,
  NotificationType,
  Allowance,
  Household,
  SpendingLimit,
  GroupMember,
} from './entities';
export type {
  AnalyticsOverview,
  Bill,
  BudgetSuggestion,
  CashFlowData,
  CategoryBreakdown,
  CategoryStat,
  DateRange,
  FinancialHealth,
  Goal,
  InsightsResponse,
  TrendData,
  ChatConversation,
  AuthResponse,
  Session,
  DuplicateGroup,
  TransactionSourceLink,
  AsyncState,
  LoadingState,
} from './api.types';
// Enums (values) declared in group.types — re-export directly so isolatedModules
// can see they are values, not types.
export {
  AllowanceFrequency,
  HouseholdRole,
  SpendingLimitPeriod,
  SplitType,
} from './group.types';
export type { AdminUser } from './auth.types';
