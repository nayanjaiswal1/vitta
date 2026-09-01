import { Repository } from 'typeorm';
import { AiCategorizationFeedback, AICategorizationFeedbackKind } from '@database/entities';
type FeedbackType = AICategorizationFeedbackKind;
declare const FeedbackType: typeof AICategorizationFeedbackKind;
export interface SubmitFeedbackDto {
    transactionId: string;
    transactionDescription?: string;
    suggestedCategoryId: string | null;
    correctCategoryId: string;
    kind: FeedbackType;
    originalConfidence?: number;
    alternativeSuggestions?: {
        categoryId: string;
        confidence: number;
    }[];
}
export declare class AiCategorizationFeedbackService {
    private feedbackRepository;
    constructor(feedbackRepository: Repository<AiCategorizationFeedback>);
    submitFeedback(userId: string, dto: SubmitFeedbackDto): Promise<AiCategorizationFeedback>;
    getUserFeedback(userId: string, limit?: number): Promise<AiCategorizationFeedback[]>;
    getFeedbackStats(userId: string): Promise<{
        total: number;
        accepted: number;
        rejected: number;
        corrected: number;
        accuracy: number;
        categoryStats: {
            categoryId: string;
            accuracy: number;
            totalSuggestions: number;
        }[];
    }>;
    getCategorizationPatterns(userId: string): Promise<any[]>;
}
export {};
