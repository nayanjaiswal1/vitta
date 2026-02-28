import { SetMetadata } from '@nestjs/common';

export interface OwnershipMetadata {
  entity: any;
  idParam?: string;
}

export const OWNERSHIP_KEY = 'ownership';
export const Ownership = (entity: any, idParam: string = 'id') =>
  SetMetadata(OWNERSHIP_KEY, { entity, idParam } as OwnershipMetadata);
