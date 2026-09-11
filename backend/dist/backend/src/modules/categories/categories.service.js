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
            .andWhere('category.userId IS NULL');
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
            .andWhere('category.userId = :userId', { userId });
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
        category.isActive = false;
        return this.categoryRepository.save(category);
    }
    async getDescendants(id, userId) {
        const category = await this.findOne(id, userId);
        return this.categoryRepository.findDescendants(category);
    }
    async getAncestors(id, userId) {
        const category = await this.findOne(id, userId);
        return this.categoryRepository.findAncestors(category);
    }
    async merge(primaryId, secondaryIds, userId) {
        const primary = await this.findOne(primaryId, userId);
        if (primary.isDefault) {
            throw new common_1.ForbiddenException('Cannot merge into default categories');
        }
        const secondaryCategories = await Promise.all(secondaryIds.map((id) => this.findOne(id, userId)));
        for (const category of secondaryCategories) {
            if (category.isDefault) {
                throw new common_1.ForbiddenException('Cannot merge default categories');
            }
            if (category.id === primaryId) {
                throw new common_1.BadRequestException('Cannot merge a category with itself');
            }
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            for (const secondary of secondaryCategories) {
                await queryRunner.manager
                    .createQueryBuilder()
                    .update(entities_1.Transaction)
                    .set({ categoryId: primaryId })
                    .where('categoryId = :categoryId', { categoryId: secondary.id })
                    .execute();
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