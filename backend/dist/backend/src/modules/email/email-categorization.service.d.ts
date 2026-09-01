import { Repository } from 'typeorm';
import { Category } from '@database/entities';
export declare class EmailCategorizationService {
    private categoryRepository;
    private readonly logger;
    private readonly merchantCategoryMap;
    private readonly keywordCategoryMap;
    private readonly categoryNameMap;
    constructor(categoryRepository: Repository<Category>);
    categorizeTransaction(userId: string, merchant: string | undefined, description: string, amount: number, type: 'income' | 'expense'): Promise<{
        categoryId: string | null;
        confidence: number;
    }>;
    private findCategoryByMerchant;
    private findCategoryByKeywords;
    private findCategoryByAmount;
    private findCategoryByTag;
    bulkCategorizeTransactions(userId: string, transactions: Array<{
        merchant?: string;
        description: string;
        amount: number;
        type: 'income' | 'expense';
    }>): Promise<Array<{
        categoryId: string | null;
        confidence: number;
    }>>;
}
