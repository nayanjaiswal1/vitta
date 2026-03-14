import { SetMetadata } from '@nestjs/common';
import { EntityTarget } from 'typeorm';

export interface OwnershipMetadata {
  entity: EntityTarget<unknown>;
  idParam?: string;
  ownerField?: string;
}

export const OWNERSHIP_KEY = 'ownership';

/**
 * Decorator to mark an endpoint as requiring ownership validation
 * @param entity - The TypeORM entity to check ownership against
 * @param idParam - The route parameter name containing the entity ID (default: 'id')
 * @param ownerField - The field name to check for ownership (default: 'userId')
 */
export const Ownership = (
  entity: EntityTarget<unknown>,
  idParam: string = 'id',
  ownerField: string = 'userId',
) => SetMetadata(OWNERSHIP_KEY, { entity, idParam, ownerField } as OwnershipMetadata);

/**
 * Decorator to specify the ID parameter name for ownership validation
 * Use this for more declarative parameter specification
 * @param paramName - The route parameter name containing the entity ID
 */
export const OwnerParam = (paramName: string) => SetMetadata(OWNERSHIP_KEY + ':param', paramName);

/**
 * Decorator to specify a custom owner field for ownership validation
 * Use this when the entity uses a different field for ownership
 * @param fieldName - The field name to check for ownership (e.g., 'userId', 'ownerId')
 */
export const OwnerField = (fieldName: string) => SetMetadata(OWNERSHIP_KEY + ':field', fieldName);
