import { BaseEntity } from '../common/base.entity';
import { Category } from './category.entity';
import { User } from './user.entity';
export declare class UserCategoryPreference extends BaseEntity {
    userId: string;
    user: User;
    categoryId: string;
    category: Category;
    isHidden: boolean;
    sortOrder: number | null;
}
