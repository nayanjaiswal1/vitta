import { EntityTarget } from 'typeorm';
export interface OwnershipMetadata {
    entity: EntityTarget<unknown>;
    idParam?: string;
    ownerField?: string;
}
export declare const OWNERSHIP_KEY = "ownership";
export declare const Ownership: (entity: EntityTarget<unknown>, idParam?: string, ownerField?: string) => import("@nestjs/common").CustomDecorator<string>;
export declare const OwnerParam: (paramName: string) => import("@nestjs/common").CustomDecorator<string>;
export declare const OwnerField: (fieldName: string) => import("@nestjs/common").CustomDecorator<string>;
