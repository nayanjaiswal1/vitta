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
