import { TransactionPatternService } from '../transaction-pattern.service';
import { TransactionPattern } from '@database/entities';
export declare class TransactionPatternsController {
    private readonly patternService;
    constructor(patternService: TransactionPatternService);
    getPatterns(userId: string, activeOnly?: string): Promise<TransactionPattern[]>;
    markPatternUsed(patternId: string, userId: string): Promise<{
        success: boolean;
    }>;
    disablePattern(patternId: string, userId: string): Promise<{
        success: boolean;
    }>;
    deletePattern(patternId: string, userId: string): Promise<{
        success: boolean;
    }>;
}
