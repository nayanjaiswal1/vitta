import { SoftDeletableEntity } from '../common/base.entity';
import { Category } from './category.entity';
import { User } from './user.entity';
export declare class TransactionPattern extends SoftDeletableEntity {
    userId: string;
    user: User;
    name: string;
    description: string | null;
    keywords: string[];
    merchantName: string | null;
    merchantPattern: string | null;
    suggestedCategoryId: string | null;
    suggestedCategory: Category | null;
    suggestedType: string | null;
    suggestedAccountId: string | null;
    suggestedTagIds: string[];
    suggestedLocation: string | null;
    suggestedNotes: string | null;
    averageAmount: string | null;
    lastAmount: string | null;
    matchCount: number;
    confidence: string;
    isAutoLearned: boolean;
    isActive: boolean;
    lastUsedAt: Date | null;
    firstUsedAt: Date | null;
}
