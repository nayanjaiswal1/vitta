/**
 * Shared entity type definitions
 * Re-exports from shared types
 */

export * from '../../../shared/types/entities';

export interface ApiToken {
  id: string;
  name: string;
  token: string;
  scopes: string[];
  expiresAt: string | null;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}
