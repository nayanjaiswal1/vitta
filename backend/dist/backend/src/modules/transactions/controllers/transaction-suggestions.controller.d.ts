import { TransactionPatternService } from '../transaction-pattern.service';
export declare class TransactionSuggestionsController {
    private readonly patternService;
    constructor(patternService: TransactionPatternService);
    getSuggestions(userId: string, description: string, limit?: number): Promise<import("../transaction-pattern.service").TransactionSuggestion[]>;
}
