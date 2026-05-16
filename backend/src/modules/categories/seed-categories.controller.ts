import { Controller, Post, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { RolesGuard } from '@common/guards/roles.guard';
import { Category, CategoryKind, UserRole } from '@database/entities';
import { defaultCategories } from '@database/seeds/default-categories.seed';

interface CategorySeedData {
  name: string;
  type: CategoryKind;
  icon: string;
  color: string;
  isDefault: boolean;
  description?: string;
  children?: CategorySeedData[];
}

@Controller('categories/seed')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SeedCategoriesController {
  constructor(
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  async seedDefaultCategories() {
    // Check if categories already exist
    const existingCount = await this.categoryRepository.count({
      where: { isDefault: true },
    });

    if (existingCount > 0) {
      return {
        message: 'Default categories already exist',
        count: existingCount,
      };
    }

    let createdCount = 0;

    for (const categoryData of defaultCategories as CategorySeedData[]) {
      const { children, ...parentData } = categoryData;

      // Create parent category
      const parent = this.categoryRepository.create({
        ...parentData,
        userId: null, // Global category
      });
      const savedParent = await this.categoryRepository.save(parent);
      createdCount++;

      // Create children if they exist
      if (children && children.length > 0) {
        for (const childData of children) {
          const child = this.categoryRepository.create({
            ...childData,
            kind: (parentData as any).kind || (parentData as any).type, // TODO: type → kind
            isDefault: true,
            userId: null, // Global category
            parent: savedParent,
          } as any);
          await this.categoryRepository.save(child);
          createdCount++;
        }
      }
    }

    return {
      message: 'Default categories created successfully',
      count: createdCount,
    };
  }
}
