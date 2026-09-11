import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CategoryKind } from '@database/entities';
export declare class CategoriesController {
    private readonly categoriesService;
    constructor(categoriesService: CategoriesService);
    create(userId: string, createDto: CreateCategoryDto): Promise<import("@database/entities").Category>;
    findAll(userId: string, includeDefault?: boolean, search?: string, type?: string, limit?: number, offset?: number): Promise<{
        type: CategoryKind;
        isReadOnly: boolean;
        name: string;
        kind: CategoryKind;
        icon: string | null;
        iconUrl: string | null;
        color: string | null;
        isDefault: boolean;
        isActive: boolean;
        isArchived: boolean;
        description: string | null;
        usageCount: number;
        userId: string | null;
        user: import("@database/entities").User | null;
        parentId: string | null;
        parent: import("@database/entities").Category | null;
        path: string | null;
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findTree(userId: string): Promise<{
        type: CategoryKind;
        isReadOnly: boolean;
        name: string;
        kind: CategoryKind;
        icon: string | null;
        iconUrl: string | null;
        color: string | null;
        isDefault: boolean;
        isActive: boolean;
        isArchived: boolean;
        description: string | null;
        usageCount: number;
        userId: string | null;
        user: import("@database/entities").User | null;
        parentId: string | null;
        parent: import("@database/entities").Category | null;
        path: string | null;
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findByType(userId: string, type: CategoryKind): Promise<import("@database/entities").Category[]>;
    findOne(id: string, userId: string): Promise<import("@database/entities").Category>;
    getDescendants(id: string, userId: string): Promise<import("@database/entities").Category[]>;
    getAncestors(id: string, userId: string): Promise<import("@database/entities").Category[]>;
    update(id: string, userId: string, updateDto: UpdateCategoryDto): Promise<import("@database/entities").Category>;
    remove(id: string, userId: string): Promise<import("@database/entities").Category>;
    merge(userId: string, mergeDto: {
        primaryId: string;
        secondaryIds: string[];
    }): Promise<{
        success: boolean;
        message: string;
        primaryCategory: import("@database/entities").Category;
    }>;
    archive(id: string, userId: string): Promise<import("@database/entities").Category>;
    unarchive(id: string, userId: string): Promise<import("@database/entities").Category>;
    getUsageStats(userId: string): Promise<{
        id: string;
        name: string;
        kind: CategoryKind;
        usageCount: number;
        isArchived: boolean;
        createdAt: Date;
    }[]>;
    getArchived(userId: string): Promise<import("@database/entities").Category[]>;
    hideCategory(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    showCategory(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getHiddenCategories(userId: string): Promise<import("@database/entities").Category[]>;
}
