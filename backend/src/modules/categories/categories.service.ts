import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, TreeRepository, DataSource } from 'typeorm';
import {
  Category,
  CategoryKind,
  Transaction,
  UserCategoryPreference,
  SpendingLimit,
  TransactionPattern,
  AiCategorizationFeedback,
  Budget,
  Reminder,
  TransactionLineItem,
  LedgerEntry,
} from '@database/entities';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { RecalibrationAction } from './dto/recalibration.dto';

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
      .andWhere('category.userId IS NULL')
      .andWhere('category.isActive = :isActive', { isActive: true });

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
      .andWhere('category.userId = :userId', { userId })
      .andWhere('category.isActive = :isActive', { isActive: true });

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

    // Block deletion while the category is still in use, rather than silently
    // orphaning linked records (see getCategoryUsage for what counts as "in use").
    const blockers = await this.getCategoryUsage(id);
    if (Object.values(blockers).some((count) => count > 0)) {
      throw new ConflictException({
        statusCode: 409,
        message: `"${category.name}" is still in use and can't be deleted`,
        blockers,
      });
    }

    // Soft delete
    category.isActive = false;
    return this.categoryRepository.save(category);
  }

  // What's currently attached to a category — used to block deletion and to explain why.
  async getCategoryUsage(id: string) {
    const [transactions, budgets, reminders, spendingLimits, children] = await Promise.all([
      this.dataSource.getRepository(Transaction).count({ where: { categoryId: id } }),
      this.dataSource.getRepository(Budget).count({ where: { categoryId: id } }),
      this.dataSource.getRepository(Reminder).count({ where: { categoryId: id } }),
      this.dataSource.getRepository(SpendingLimit).count({ where: { categoryId: id } }),
      this.categoryRepository.count({ where: { parentId: id, isActive: true } }),
    ]);

    return { transactions, budgets, reminders, spendingLimits, children };
  }

  async getDescendants(id: string, userId: string) {
    const category = await this.findOne(id, userId);
    return this.categoryRepository.findDescendants(category);
  }

  async getAncestors(id: string, userId: string) {
    const category = await this.findOne(id, userId);
    return this.categoryRepository.findAncestors(category);
  }

  // Walks the parent chain starting at newParentId; true if categoryId is found along the
  // way, meaning making newParentId the parent of categoryId would create a cycle (either
  // directly, or because newParentId is already a descendant of categoryId).
  private async wouldCreateCycle(categoryId: string, newParentId: string): Promise<boolean> {
    if (categoryId === newParentId) return true;

    let currentId: string | null = newParentId;
    let hops = 0;
    while (currentId && hops < 50) {
      if (currentId === categoryId) return true;
      const current = await this.categoryRepository.findOne({
        where: { id: currentId },
        select: ['id', 'parentId'],
      });
      currentId = current?.parentId ?? null;
      hops++;
    }
    return false;
  }

  // NEW: Merge categories
  async merge(primaryId: string, secondaryIds: string[], userId: string) {
    const primary = await this.findOne(primaryId, userId);

    if (primary.isDefault) {
      throw new ForbiddenException('Cannot merge into default categories');
    }
    if (!primary.isActive) {
      throw new BadRequestException('Cannot merge into an inactive category');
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
      if (!category.isActive) {
        throw new BadRequestException(`Category "${category.name}" is already inactive`);
      }
      if (category.id === primaryId) {
        throw new BadRequestException('Cannot merge a category with itself');
      }
      if (await this.wouldCreateCycle(category.id, primaryId)) {
        throw new BadRequestException(
          `Cannot merge "${category.name}" — it is an ancestor of the target category`,
        );
      }
    }

    // Use transaction to ensure atomicity
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const changes: Record<string, number> = {};
    const track = (table: string, affected: number | null | undefined) => {
      changes[table] = (changes[table] || 0) + (affected || 0);
    };

    try {
      for (const secondary of secondaryCategories) {
        const secondaryId = secondary.id;

        const tx = await queryRunner.manager
          .createQueryBuilder()
          .update(Transaction)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('transactions', tx.affected);

        const spendingLimits = await queryRunner.manager
          .createQueryBuilder()
          .update(SpendingLimit)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('spendingLimits', spendingLimits.affected);

        const patterns = await queryRunner.manager
          .createQueryBuilder()
          .update(TransactionPattern)
          .set({ suggestedCategoryId: primaryId })
          .where('suggestedCategoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('transactionPatterns', patterns.affected);

        const suggestedFeedback = await queryRunner.manager
          .createQueryBuilder()
          .update(AiCategorizationFeedback)
          .set({ suggestedCategoryId: primaryId })
          .where('suggestedCategoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        const acceptedFeedback = await queryRunner.manager
          .createQueryBuilder()
          .update(AiCategorizationFeedback)
          .set({ acceptedCategoryId: primaryId })
          .where('acceptedCategoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track(
          'aiCategorizationFeedback',
          (suggestedFeedback.affected || 0) + (acceptedFeedback.affected || 0),
        );

        const budgets = await queryRunner.manager
          .createQueryBuilder()
          .update(Budget)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('budgets', budgets.affected);

        const reminders = await queryRunner.manager
          .createQueryBuilder()
          .update(Reminder)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('reminders', reminders.affected);

        const lineItems = await queryRunner.manager
          .createQueryBuilder()
          .update(TransactionLineItem)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('transactionLineItems', lineItems.affected);

        const ledgerEntries = await queryRunner.manager
          .createQueryBuilder()
          .update(LedgerEntry)
          .set({ categoryId: primaryId })
          .where('categoryId = :categoryId', { categoryId: secondaryId })
          .execute();
        track('ledgerEntries', ledgerEntries.affected);

        // UserCategoryPreference is NOT NULL and unique on (userId, categoryId) — reassigning
        // could collide with a preference row the user already has for `primary`. Delete the
        // secondary's row in that case instead of reassigning into a duplicate.
        const existingPrimaryPreference = await queryRunner.manager.findOne(
          UserCategoryPreference,
          { where: { userId, categoryId: primaryId } },
        );
        if (existingPrimaryPreference) {
          const deleted = await queryRunner.manager.delete(UserCategoryPreference, {
            userId,
            categoryId: secondaryId,
          });
          track('userCategoryPreferences', deleted.affected);
        } else {
          const preferences = await queryRunner.manager
            .createQueryBuilder()
            .update(UserCategoryPreference)
            .set({ categoryId: primaryId })
            .where('categoryId = :categoryId AND userId = :userId', {
              categoryId: secondaryId,
              userId,
            })
            .execute();
          track('userCategoryPreferences', preferences.affected);
        }

        // Reparent secondary's children onto primary. `id != primaryId` is a belt-and-suspenders
        // guard against a self-loop — the ancestor check above already rejects the case where
        // primary is a descendant of secondary, which is the only way that could happen.
        const reparented = await queryRunner.manager
          .createQueryBuilder()
          .update(Category)
          .set({ parentId: primaryId })
          .where('parentId = :categoryId AND id != :primaryId', {
            categoryId: secondaryId,
            primaryId,
          })
          .execute();
        track('reparentedChildren', reparented.affected);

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
        changes,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  // NEW: Apply a set of AI-suggested recalibration actions (merge / reparent / iconFix).
  // Each action is re-validated against current DB state — a suggestion that's gone stale
  // (e.g. the category was already merged away since analysis ran) is skipped, not fatal to
  // the rest of the batch.
  async applyRecalibration(userId: string, actions: RecalibrationAction[]) {
    const applied: Array<{ type: RecalibrationAction['type']; summary: string }> = [];
    const skipped: Array<{ type: RecalibrationAction['type']; reason: string }> = [];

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
              throw new ForbiddenException('Cannot reparent a default category');
            }
            if (!category.isActive) {
              throw new BadRequestException('Category is no longer active');
            }
            if (action.suggestedParentId) {
              if (await this.wouldCreateCycle(category.id, action.suggestedParentId)) {
                throw new BadRequestException('Reparenting would create a cycle');
              }
              category.parent = await this.findOne(action.suggestedParentId, userId);
            } else {
              category.parent = null;
            }
            await this.categoryRepository.save(category);
            applied.push({ type: 'reparent', summary: `Reparented "${category.name}"` });
            break;
          }
          case 'iconFix': {
            const category = await this.findOne(action.categoryId, userId);
            if (category.isDefault) {
              throw new ForbiddenException('Cannot change the icon of a default category');
            }
            if (!category.isActive) {
              throw new BadRequestException('Category is no longer active');
            }
            category.icon = action.suggestedIcon;
            await this.categoryRepository.save(category);
            applied.push({ type: 'iconFix', summary: `Updated icon for "${category.name}"` });
            break;
          }
          default:
            throw new BadRequestException('Unrecognized recalibration action type');
        }
      } catch (error) {
        skipped.push({
          type: action.type,
          reason: error instanceof Error ? error.message : 'Failed to apply suggestion',
        });
      }
    }

    return { applied, skipped };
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
