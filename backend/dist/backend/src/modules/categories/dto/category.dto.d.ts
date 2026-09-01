import { CategoryKind } from '@database/entities';
export declare class CreateCategoryDto {
    name: string;
    type: CategoryKind;
    icon?: string;
    color?: string;
    parentId?: string;
    description?: string;
}
export declare class UpdateCategoryDto {
    name?: string;
    type?: CategoryKind;
    icon?: string;
    color?: string;
    parentId?: string;
    description?: string;
    isActive?: boolean;
}
