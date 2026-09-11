import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, TreeRepository, DataSource } from 'typeorm';
import { Category, CategoryKind, Transaction, UserCategoryPreference } from '@database/entities';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: TreeRepository<Category>,
    @InjectRepository(UserCategoryPreference)
    private userCategoryPreferenceRepository: Repository<UserCategoryPreference>,
    private dataSource: DataSource,
  ) {}

  async create(userId: string, createDto: CreateCategoryDto) {
    // Check if category already exists for this user
    const existing = await this.categoryRepository.findOne({
      where: {
        name: createDto.name,
        userId,
      },
    });

    if (existing) {
      throw new ConflictException('Category with this name already exists');
    }

    // The API contract exposes `type`, but the entity column is `kind`.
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

  async findAll(
    userId: string,
    filters?: {
      includeDefault?: boolean;
      search?: string;
      type?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    // Get all default categories (shared across all users)
    // Use getRawMany to get parentId directly from database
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

    // Get user's custom categories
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

    // Get user's hidden categories
    const hiddenPreferences = await this.userCategoryPreferenceRepository.find({
      where: { userId, isHidden: true },
    });
    const hiddenCategoryIds = new Set(hiddenPreferences.map((p) => p.categoryId));

    // Filter out hidden default categories
    const visibleDefaults = defaultCategories.filter((cat) => !hiddenCategoryIds.has(cat.id));

    // Combine and add isReadOnly field for frontend
    const allCategories = [...visibleDefaults, ...customCategories];

    const result = allCategories.map((cat: Category) => ({
      ...cat,
      type: cat.kind, // API contract exposes `type`; entity column is `kind`
      isReadOnly: cat.isDefault && cat.userId === null, // Default categories are read-only
    }));

    return result;
  }

  async findTree(userId: string) {
    const categories = await this.findAll(userId);
    // buildTrees is not available in this TypeORM version, return flat list
    return categories;
  }

  async findByType(userId: string, type: CategoryKind) {
    return this.categoryRepository.find({
      where: { userId, kind: type },
      relations: ['parent', 'children'],
      order: { name: 'ASC' },
    });
  }

  async findOne(id: string, userId: string) {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['parent', 'children'],
    });

    if (!category) {
      throw new NotFoundException('Category not found');
    }

    // Check ownership - user can access their own categories or default categories
    if (category.userId && category.userId !== userId) {
      throw new ForbiddenException('You do not have access to this category');
    }

    return category;
  }

  async update(id: string, userId: string, updateDto: UpdateCategoryDto) {
    const category = await this.findOne(id, userId);

    // Cannot modify default categories
    if (category.isDefault) {
      throw new ForbiddenException('Cannot modify default categories');
    }

    if (updateDto.parentId) {
      const parent = await this.findOne(updateDto.parentId, userId);
      category.parent = parent;
    }

    // The API contract exposes `type`, but the entity column is `kind`.
    const { type, ...rest } = updateDto;
    Object.assign(category, rest);
    if (type !== undefined) {
      category.kind = type;
    }
    return this.categoryRepository.save(category);
  }

  async remove(id: string, userId: string) {
    const category = await this.findOne(id, userId);

    if (category.isDefault) {
      throw new ForbiddenException('Cannot delete default categories');
    }

    // Soft delete
    category.isActive = false;
    return this.categoryRepository.save(category);
  }

  async getDescendants(id: string, userId: string) {
    const category = await this.findOne(id, userId);
    return this.categoryRepository.findDescendants(category);
  }

  async getAncestors(id: string, userId: string) {
    const category = await this.findOne(id, userId);
    return this.categoryRepository.findAncestors(category);
  }

  // NEW: Merge categories
  async merge(primaryId: string, secondaryIds: string[], userId: string) {
    const primary = await this.findOne(primaryId, userId);

    if (primary.isDefault) {
      throw new ForbiddenException('Cannot merge into default categories');
    }

    // Validate all secondary categories
    const secondaryCategories = await Promise.all(
      secondaryIds.map((id) => this.findOne(id, userId)),
    );

    // Check all categories belong to user
    for (const category of secondaryCategories) {
      if (category.isDefault) {
        throw new ForbiddenException('Cannot merge default categories');
      }
      if (category.id === primaryId) {
        throw new BadRequestException('Cannot merge a category with itself');
      }
    }

    // Use transaction to ensure atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Update all transactions pointing to secondary categories
      for (const secondary of secondaryCategories) {
        await queryRunner.manager
          .createQueryBuilder()
          .update(Transaction)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondary.id })
          .execute();

        // Increment usage count
        primary.usageCount += secondary.usageCount; // TODO: matchCount → usageCount

        // Soft delete secondary category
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
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // NEW: Archive category
  async archive(id: string, userId: string) {
    const category = await this.findOne(id, userId);

    if (category.isDefault) {
      throw new ForbiddenException('Cannot archive default categories');
    }

    category.isArchived = true;
    return this.categoryRepository.save(category);
  }

  // NEW: Unarchive category
  async unarchive(id: string, userId: string) {
    const category = await this.findOne(id, userId);

    if (category.isDefault) {
      throw new ForbiddenException('Cannot unarchive default categories');
    }

    category.isArchived = false;
    return this.categoryRepository.save(category);
  }

  // NEW: Get usage statistics
  async getUsageStats(userId: string) {
    const categories = await this.findAll(userId);

    // Calculate usage count from transactions
    const stats = await Promise.all(
      categories.map(async (category) => {
        const transactionCount = await this.dataSource
          .getRepository(Transaction)
          .count({ where: { categoryId: category.id } });

        return {
          id: category.id,
          name: category.name,
          kind: category.kind, // TODO: type → kind
          usageCount: transactionCount, // TODO: matchCount → usageCount
          isArchived: category.isArchived,
          createdAt: category.createdAt,
        };
      }),
    );

    // Sort by usage count descending
    return stats.sort((a, b) => b.usageCount - a.usageCount);
  }

  // NEW: Get archived categories
  async getArchived(userId: string) {
    return this.categoryRepository.find({
      where: { userId, isArchived: true },
      relations: ['parent', 'children'],
      order: { name: 'ASC' },
    });
  }

  // NEW: Hide a default category
  async hideCategory(categoryId: string, userId: string) {
    const category = await this.findOne(categoryId, userId);

    if (!category.isDefault) {
      throw new BadRequestException(
        'Can only hide default categories. Delete custom categories instead.',
      );
    }

    // Create or update preference
    let preference = await this.userCategoryPreferenceRepository.findOne({
      where: { userId, categoryId },
    });

    if (!preference) {
      preference = this.userCategoryPreferenceRepository.create({
        userId,
        categoryId,
        isHidden: true,
      });
    } else {
      preference.isHidden = true;
    }

    await this.userCategoryPreferenceRepository.save(preference);

    return {
      success: true,
      message: `Category "${category.name}" has been hidden`,
    };
  }

  // NEW: Show a hidden default category
  async showCategory(categoryId: string, userId: string) {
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

  // NEW: Get hidden categories
  async getHiddenCategories(userId: string) {
    const preferences = await this.userCategoryPreferenceRepository.find({
      where: { userId, isHidden: true },
      relations: ['category'],
    });

    return preferences.map((p) => p.category);
  }
}
