import { Repository } from 'typeorm';
import { Category } from '@database/entities';
export declare class SeedCategoriesController {
    private categoryRepository;
    constructor(categoryRepository: Repository<Category>);
    seedDefaultCategories(): Promise<{
        message: string;
        count: number;
    }>;
}
