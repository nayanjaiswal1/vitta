/**
 * Central export for all type definitions
 * Import types from here instead of individual files
 */

// Local types (imports shared entities for base types)
export * from './entities';
export * from './api.types';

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
