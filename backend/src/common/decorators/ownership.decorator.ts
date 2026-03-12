import { SetMetadata } from '@nestjs/common';
import { EntityTarget } from 'typeorm';

export interface OwnershipMetadata {
  entity: EntityTarget<unknown>;
  idParam?: string;
}

export const OWNERSHIP_KEY = 'ownership';
export const Ownership = (entity: EntityTarget<unknown>, idParam: string = 'id') =>
  SetMetadata(OWNERSHIP_KEY, { entity, idParam } as OwnershipMetadata);
