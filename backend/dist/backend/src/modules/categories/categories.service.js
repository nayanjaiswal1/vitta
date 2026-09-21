"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoriesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let CategoriesService = class CategoriesService {
    constructor(categoryRepository, userCategoryPreferenceRepository, dataSource) {
        this.categoryRepository = categoryRepository;
        this.userCategoryPreferenceRepository = userCategoryPreferenceRepository;
        this.dataSource = dataSource;
    }
    async create(userId, createDto) {
        const existing = await this.categoryRepository.findOne({
            where: {
                name: createDto.name,
                userId,
            },
        });
        if (existing) {
            throw new common_1.ConflictException('Category with this name already exists');
        }
        const { type, ...rest } = createDto;
        const category = this.categoryRepository.create({
            ...rest,
            kind: type,
            userId,
        });
        if (createDto.parentId) {
            const parent = await this.findOne(createDto.parentId, userId);
            category.parent = parent;
        }
        return this.categoryRepository.save(category);
    }
    async findAll(userId, filters) {
        let defaultCategoriesQuery = this.categoryRepository
            .createQueryBuilder('category')
            .select([
            'category.id',
            'category.name',
            'category.kind',
            'category.icon',
            'category.iconUrl',
            'category.color',
            'category.description',
            'category.isDefault',
            'category.isActive',
            'category.isArchived',
            'category.usageCount',
            'category.userId',
            'category.parentId',
            'category.createdAt',
            'category.updatedAt',
        ])
            .andWhere('category.isDefault = :isDefault', { isDefault: true })
            .andWhere('category.userId IS NULL')
            .andWhere('category.isActive = :isActive', { isActive: true });
        if (filters?.search) {
            defaultCategoriesQuery = defaultCategoriesQuery.andWhere('category.name ILIKE :search', {
                search: `%${filters.search}%`,
            });
        }
        const defaultCategories = await defaultCategoriesQuery.getMany();
        let customCategoriesQuery = this.categoryRepository
            .createQueryBuilder('category')
            .select([
            'category.id',
            'category.name',
            'category.kind',
            'category.icon',
            'category.iconUrl',
            'category.color',
            'category.description',
            'category.isDefault',
            'category.isActive',
            'category.isArchived',
            'category.usageCount',
            'category.userId',
            'category.parentId',
            'category.createdAt',
            'category.updatedAt',
        ])
            .andWhere('category.userId = :userId', { userId })
            .andWhere('category.isActive = :isActive', { isActive: true });
        if (filters?.search) {
            customCategoriesQuery = customCategoriesQuery.andWhere('category.name ILIKE :search', {
                search: `%${filters.search}%`,
            });
        }
        const customCategories = await customCategoriesQuery.getMany();
        const hiddenPreferences = await this.userCategoryPreferenceRepository.find({
            where: { userId, isHidden: true },
        });
        const hiddenCategoryIds = new Set(hiddenPreferences.map((p) => p.categoryId));
        const visibleDefaults = defaultCategories.filter((cat) => !hiddenCategoryIds.has(cat.id));
        const allCategories = [...visibleDefaults, ...customCategories];
        const result = allCategories.map((cat) => ({
            ...cat,
            type: cat.kind,
            isReadOnly: cat.isDefault && cat.userId === null,
        }));
        return result;
    }
    async findTree(userId) {
        const categories = await this.findAll(userId);
        return categories;
    }
    async findByType(userId, type) {
        return this.categoryRepository.find({
            where: { userId, kind: type },
            relations: ['parent', 'children'],
            order: { name: 'ASC' },
        });
    }
    async findOne(id, userId) {
        const category = await this.categoryRepository.findOne({
            where: { id },
            relations: ['parent', 'children'],
        });
        if (!category) {
            throw new common_1.NotFoundException('Category not found');
        }
        if (category.userId && category.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this category');
        }
        return category;
    }
    async update(id, userId, updateDto) {
        const category = await this.findOne(id, userId);
        if (category.isDefault) {
            throw new common_1.ForbiddenException('Cannot modify default categories');
        }
        if (updateDto.parentId) {
            const parent = await this.findOne(updateDto.parentId, userId);
            category.parent = parent;
        }
        const { type, ...rest } = updateDto;
        Object.assign(category, rest);
        if (type !== undefined) {
            category.kind = type;
        }
        return this.categoryRepository.save(category);
    }
    async remove(id, userId) {
        const category = await this.findOne(id, userId);
        if (category.isDefault) {
            throw new common_1.ForbiddenException('Cannot delete default categories');
        }
        const blockers = await this.getCategoryUsage(id);
        if (Object.values(blockers).some((count) => count > 0)) {
            throw new common_1.ConflictException({
                statusCode: 409,
                message: `"${category.name}" is still in use and can't be deleted`,
                blockers,
            });
        }
        category.isActive = false;
        return this.categoryRepository.save(category);
    }
    async getCategoryUsage(id) {
        const [transactions, budgets, reminders, spendingLimits, children] = await Promise.all([
            this.dataSource.getRepository(entities_1.Transaction).count({ where: { categoryId: id } }),
            this.dataSource.getRepository(entities_1.Budget).count({ where: { categoryId: id } }),
            this.dataSource.getRepository(entities_1.Reminder).count({ where: { categoryId: id } }),
            this.dataSource.getRepository(entities_1.SpendingLimit).count({ where: { categoryId: id } }),
            this.categoryRepository.count({ where: { parentId: id, isActive: true } }),
        ]);
        return { transactions, budgets, reminders, spendingLimits, children };
    }
    async getDescendants(id, userId) {
        const category = await this.findOne(id, userId);
        return this.categoryRepository.findDescendants(category);
    }
    async getAncestors(id, userId) {
        const category = await this.findOne(id, userId);
        return this.categoryRepository.findAncestors(category);
    }
    async wouldCreateCycle(categoryId, newParentId) {
        if (categoryId === newParentId)
            return true;
        let currentId = newParentId;
        let hops = 0;
        while (currentId && hops < 50) {
            if (currentId === categoryId)
                return true;
            const current = await this.categoryRepository.findOne({
                where: { id: currentId },
                select: ['id', 'parentId'],
            });
            currentId = current?.parentId ?? null;
            hops++;
        }
        return false;
    }
    async merge(primaryId, secondaryIds, userId) {
        const primary = await this.findOne(primaryId, userId);
        if (primary.isDefault) {
            throw new common_1.ForbiddenException('Cannot merge into default categories');
        }
        if (!primary.isActive) {
            throw new common_1.BadRequestException('Cannot merge into an inactive category');
        }
        const secondaryCategories = await Promise.all(secondaryIds.map((id) => this.findOne(id, userId)));
        for (const category of secondaryCategories) {
            if (category.isDefault) {
                throw new common_1.ForbiddenException('Cannot merge default categories');
            }
            if (!category.isActive) {
                throw new common_1.BadRequestException(`Category "${category.name}" is already inactive`);
            }
            if (category.id === primaryId) {
                throw new common_1.BadRequestException('Cannot merge a category with itself');
            }
            if (await this.wouldCreateCycle(category.id, primaryId)) {
                throw new common_1.BadRequestException(`Cannot merge "${category.name}" — it is an ancestor of the target category`);
            }
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        const changes = {};
        const track = (table, affected) => {
            changes[table] = (changes[table] || 0) + (affected || 0);
        };
        try {
            for (const secondary of secondaryCategories) {
                const secondaryId = secondary.id;
                const tx = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.Transaction)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('transactions', tx.affected);
                const spendingLimits = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.SpendingLimit)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('spendingLimits', spendingLimits.affected);
                const patterns = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.TransactionPattern)
                    .set({ suggestedCategoryId: primaryId })
                    .where('suggestedCategoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('transactionPatterns', patterns.affected);
                const suggestedFeedback = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.AiCategorizationFeedback)
                    .set({ suggestedCategoryId: primaryId })
                    .where('suggestedCategoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                const acceptedFeedback = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.AiCategorizationFeedback)
                    .set({ acceptedCategoryId: primaryId })
                    .where('acceptedCategoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('aiCategorizationFeedback', (suggestedFeedback.affected || 0) + (acceptedFeedback.affected || 0));
                const budgets = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.Budget)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('budgets', budgets.affected);
                const reminders = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.Reminder)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('reminders', reminders.affected);
                const lineItems = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.TransactionLineItem)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('transactionLineItems', lineItems.affected);
                const ledgerEntries = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.LedgerEntry)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondaryId })
                    .execute();
                track('ledgerEntries', ledgerEntries.affected);
                const existingPrimaryPreference = await queryRunner.manager.findOne(entities_1.UserCategoryPreference, { where: { userId, categoryId: primaryId } });
                if (existingPrimaryPreference) {
                    const deleted = await queryRunner.manager.delete(entities_1.UserCategoryPreference, {
                        userId,
                        categoryId: secondaryId,
                    });
                    track('userCategoryPreferences', deleted.affected);
                }
                else {
                    const preferences = await queryRunner.manager
                        .createQueryBuilder()
                        .update(entities_1.UserCategoryPreference)
                        .set({ categoryId: primaryId })
                        .where('categoryId = :categoryId AND userId = :userId', {
                        categoryId: secondaryId,
                        userId,
                    })
                        .execute();
                    track('userCategoryPreferences', preferences.affected);
                }
                const reparented = await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.Category)
                    .set({ parentId: primaryId })
                    .where('parentId = :categoryId AND id != :primaryId', {
                    categoryId: secondaryId,
                    primaryId,
                })
                    .execute();
                track('reparentedChildren', reparented.affected);
                primary.usageCount += secondary.usageCount;
                secondary.isActive = false;
                await queryRunner.manager.save(secondary);
            }
            await queryRunner.manager.save(primary);
            await queryRunner.commitTransaction();
            return {
                success: true,
                message: `Successfully merged ${secondaryIds.length} categories into ${primary.name}`,
                primaryCategory: primary,
                changes,
            };
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;
        }
        finally {
            await queryRunner.release();
        }
    }
    async applyRecalibration(userId, actions) {
        const applied = [];
        const skipped = [];
        for (const action of actions) {
            try {
                switch (action.type) {
                    case 'merge': {
                        const result = await this.merge(action.primaryId, action.secondaryIds, userId);
                        applied.push({ type: 'merge', summary: result.message });
                        break;
                    }
                    case 'reparent': {
                        const category = await this.findOne(action.categoryId, userId);
                        if (category.isDefault) {
                            throw new common_1.ForbiddenException('Cannot reparent a default category');
                        }
                        if (!category.isActive) {
                            throw new common_1.BadRequestException('Category is no longer active');
                        }
                        if (action.suggestedParentId) {
                            if (await this.wouldCreateCycle(category.id, action.suggestedParentId)) {
                                throw new common_1.BadRequestException('Reparenting would create a cycle');
                            }
                            category.parent = await this.findOne(action.suggestedParentId, userId);
                        }
                        else {
                            category.parent = null;
                        }
                        await this.categoryRepository.save(category);
                        applied.push({ type: 'reparent', summary: `Reparented "${category.name}"` });
                        break;
                    }
                    case 'iconFix': {
                        const category = await this.findOne(action.categoryId, userId);
                        if (category.isDefault) {
                            throw new common_1.ForbiddenException('Cannot change the icon of a default category');
                        }
                        if (!category.isActive) {
                            throw new common_1.BadRequestException('Category is no longer active');
                        }
                        category.icon = action.suggestedIcon;
                        await this.categoryRepository.save(category);
                        applied.push({ type: 'iconFix', summary: `Updated icon for "${category.name}"` });
                        break;
                    }
                    default:
                        throw new common_1.BadRequestException('Unrecognized recalibration action type');
                }
            }
            catch (error) {
                skipped.push({
                    type: action.type,
                    reason: error instanceof Error ? error.message : 'Failed to apply suggestion',
                });
            }
        }
        return { applied, skipped };
    }
    async archive(id, userId) {
        const category = await this.findOne(id, userId);
        if (category.isDefault) {
            throw new common_1.ForbiddenException('Cannot archive default categories');
        }
        category.isArchived = true;
        return this.categoryRepository.save(category);
    }
    async unarchive(id, userId) {
        const category = await this.findOne(id, userId);
        if (category.isDefault) {
            throw new common_1.ForbiddenException('Cannot unarchive default categories');
        }
        category.isArchived = false;
        return this.categoryRepository.save(category);
    }
    async getUsageStats(userId) {
        const categories = await this.findAll(userId);
        const stats = await Promise.all(categories.map(async (category) => {
            const transactionCount = await this.dataSource
                .getRepository(entities_1.Transaction)
                .count({ where: { categoryId: category.id } });
            return {
                id: category.id,
                name: category.name,
                kind: category.kind,
                usageCount: transactionCount,
                isArchived: category.isArchived,
                createdAt: category.createdAt,
            };
        }));
        return stats.sort((a, b) => b.usageCount - a.usageCount);
    }
    async getArchived(userId) {
        return this.categoryRepository.find({
            where: { userId, isArchived: true },
            relations: ['parent', 'children'],
            order: { name: 'ASC' },
        });
    }
    async hideCategory(categoryId, userId) {
        const category = await this.findOne(categoryId, userId);
        if (!category.isDefault) {
            throw new common_1.BadRequestException('Can only hide default categories. Delete custom categories instead.');
        }
        let preference = await this.userCategoryPreferenceRepository.findOne({
            where: { userId, categoryId },
        });
        if (!preference) {
            preference = this.userCategoryPreferenceRepository.create({
                userId,
                categoryId,
                isHidden: true,
            });
        }
        else {
            preference.isHidden = true;
        }
        await this.userCategoryPreferenceRepository.save(preference);
        return {
            success: true,
            message: `Category "${category.name}" has been hidden`,
        };
    }
    async showCategory(categoryId, userId) {
        const preference = await this.userCategoryPreferenceRepository.findOne({
            where: { userId, categoryId },
        });
        if (preference) {
            preference.isHidden = false;
            await this.userCategoryPreferenceRepository.save(preference);
        }
        return {
            success: true,
            message: 'Category has been shown',
        };
    }
    async getHiddenCategories(userId) {
        const preferences = await this.userCategoryPreferenceRepository.find({
            where: { userId, isHidden: true },
            relations: ['category'],
        });
        return preferences.map((p) => p.category);
    }
};
exports.CategoriesService = CategoriesService;
exports.CategoriesService = CategoriesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.UserCategoryPreference)),
    __metadata("design:paramtypes", [typeorm_2.TreeRepository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], CategoriesService);
//# sourceMappingURL=categories.service.js.map