import { BaseEntity } from '../common/base.entity';
import { AICategorizationFeedbackKind } from './enums';
import { Category } from './category.entity';
import { Transaction } from './transaction.entity';
import { User } from './user.entity';
export declare class AiCategorizationFeedback extends BaseEntity {
    userId: string;
    user: User;
    transactionId: string;
    transaction: Transaction;
    suggestedCategoryId: string | null;
    suggestedCategory: Category | null;
    acceptedCategoryId: string | null;
    acceptedCategory: Category | null;
    kind: AICategorizationFeedbackKind;
    confidence: number | null;
    notes: string | null;
}
