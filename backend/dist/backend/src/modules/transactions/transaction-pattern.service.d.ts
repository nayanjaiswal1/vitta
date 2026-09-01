import { Repository } from 'typeorm';
import { TransactionPattern, Transaction, TransactionType } from '@database/entities';
export interface TransactionSuggestion {
    patternId: string;
    description: string;
    merchantName?: string;
    type: TransactionType;
    categoryId?: string;
    accountId?: string;
    tagIds?: string[];
    amount?: number;
    location?: string;
    notes?: string;
    confidence: number;
    matchCount: number;
    lastUsedAt: Date | null;
}
export declare class TransactionPatternService {
    private patternRepository;
    private transactionRepository;
    private readonly logger;
    constructor(patternRepository: Repository<TransactionPattern>, transactionRepository: Repository<Transaction>);
    getSuggestions(userId: string, description: string, limit?: number): Promise<TransactionSuggestion[]>;
    learnFromTransaction(transaction: Transaction): Promise<void>;
    markPatternUsed(patternId: string, userId: string): Promise<void>;
    disablePattern(patternId: string, userId: string): Promise<void>;
    getUserPatterns(userId: string, activeOnly?: boolean): Promise<TransactionPattern[]>;
    deletePattern(patternId: string, userId: string): Promise<void>;
    private findMatchingPattern;
    private createPattern;
    private updatePattern;
    private extractKeywords;
    private extractMerchantName;
    private calculateRelevance;
    private calculateSimilarity;
    private levenshteinDistance;
    cleanupOldPatterns(): Promise<void>;
}
