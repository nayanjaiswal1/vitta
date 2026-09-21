import { Repository, TreeRepository, DataSource } from 'typeorm';
import { Category, CategoryKind, UserCategoryPreference } from '@database/entities';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { RecalibrationAction } from './dto/recalibration.dto';
export declare class CategoriesService {
    private categoryRepository;
    private userCategoryPreferenceRepository;
    private dataSource;
    constructor(categoryRepository: TreeRepository<Category>, userCategoryPreferenceRepository: Repository<UserCategoryPreference>, dataSource: DataSource);
    create(userId: string, createDto: CreateCategoryDto): Promise<Category>;
    findAll(userId: string, filters?: {
        includeDefault?: boolean;
        search?: string;
        type?: string;
        limit?: number;
        offset?: number;
    }): Promise<{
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
        parent: Category | null;
        children: Category[];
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
        parent: Category | null;
        children: Category[];
        path: string | null;
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findByType(userId: string, type: CategoryKind): Promise<Category[]>;
    findOne(id: string, userId: string): Promise<Category>;
    update(id: string, userId: string, updateDto: UpdateCategoryDto): Promise<Category>;
    remove(id: string, userId: string): Promise<Category>;
    getCategoryUsage(id: string): Promise<{
        transactions: number;
        budgets: number;
        reminders: number;
        spendingLimits: number;
        children: number;
    }>;
    getDescendants(id: string, userId: string): Promise<Category[]>;
    getAncestors(id: string, userId: string): Promise<Category[]>;
    private wouldCreateCycle;
    merge(primaryId: string, secondaryIds: string[], userId: string): Promise<{
        success: boolean;
        message: string;
        primaryCategory: Category;
        changes: Record<string, number>;
    }>;
    applyRecalibration(userId: string, actions: RecalibrationAction[]): Promise<{
        applied: {
            type: RecalibrationAction["type"];
            summary: string;
        }[];
        skipped: {
            type: RecalibrationAction["type"];
            reason: string;
        }[];
    }>;
    archive(id: string, userId: string): Promise<Category>;
    unarchive(id: string, userId: string): Promise<Category>;
    getUsageStats(userId: string): Promise<{
        id: string;
        name: string;
        kind: CategoryKind;
        usageCount: number;
        isArchived: boolean;
        createdAt: Date;
    }[]>;
    getArchived(userId: string): Promise<Category[]>;
    hideCategory(categoryId: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    showCategory(categoryId: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getHiddenCategories(userId: string): Promise<Category[]>;
}
