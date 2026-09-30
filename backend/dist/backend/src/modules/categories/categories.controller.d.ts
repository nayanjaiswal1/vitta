import { Queue } from 'bull';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CategoryKind } from '@database/entities';
import { AiService } from '../ai/ai.service';
import { JobMonitorService } from '../job-monitor/job-monitor.service';
import { RecalibrationAction } from './dto/recalibration.dto';
import { CategoryRecalibrationJobData } from './category-recalibration.processor';
export declare class CategoriesController {
    private readonly categoriesService;
    private readonly aiService;
    private readonly jobMonitorService;
    private readonly recalibrationQueue;
    constructor(categoriesService: CategoriesService, aiService: AiService, jobMonitorService: JobMonitorService, recalibrationQueue: Queue<CategoryRecalibrationJobData>);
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
        children: import("@database/entities").Category[];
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
        children: import("@database/entities").Category[];
        path: string | null;
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    findByType(userId: string, type: CategoryKind): Promise<import("@database/entities").Category[]>;
    findOne(id: string, userId: string): Promise<import("@database/entities").Category>;
    getUsage(id: string, userId: string): Promise<{
        transactions: number;
        budgets: number;
        reminders: number;
        spendingLimits: number;
        children: number;
    }>;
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
        changes: Record<string, number>;
    }>;
    analyzeRecalibration(userId: string): Promise<import("./dto/recalibration.dto").CategoryRecalibrationSuggestions>;
    applyRecalibration(userId: string, body: {
        actions: RecalibrationAction[];
    }): Promise<{
        success: boolean;
        message: string;
        jobId: import("bull").JobId;
        status: string;
    }>;
    getRecalibrationJobStatus(userId: string, jobId: string): Promise<{
        id: import("bull").JobId;
        status: "stuck" | import("bull").JobStatus;
        progress: any;
        result: any;
        failedReason: string;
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
