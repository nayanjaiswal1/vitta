import { Repository } from 'typeorm';
import { Account } from '@/database/entities/account.entity';
export interface AccountMatchResult {
    account: Account;
    confidence: number;
    matchReason: string;
    warnings?: string[];
}
export interface AccountMismatchWarning {
    severity: 'info' | 'warning' | 'error';
    message: string;
    suggestedAccountId?: string;
    details?: Record<string, unknown>;
}
export declare class AccountMatchingService {
    private accountRepository;
    private readonly logger;
    constructor(accountRepository: Repository<Account>);
    matchAccountFromStatement(userId: string, uploadedAccountId: string, statementData: {
        accountNumberLast4?: string;
        bankName?: string;
        accountHolderName?: string;
        ifscCode?: string;
        branchName?: string;
    }): Promise<{
        isCorrectAccount: boolean;
        confidence: number;
        warnings: AccountMismatchWarning[];
        suggestedAccount?: Account;
    }>;
    findBestMatchingAccount(userId: string, data: {
        accountNumberLast4?: string;
        bankName?: string;
        accountHolderName?: string;
        ifscCode?: string;
        branchName?: string;
        keywords?: string[];
    }): Promise<AccountMatchResult | null>;
    private verifyAccountMatch;
    private calculateMatchScore;
    private compareAccountNumbers;
    private compareBankNames;
    private compareNames;
    private compareStrings;
    private stringSimilarity;
    private levenshteinDistance;
    updateAccountMetadata(accountId: string, statementData: {
        accountNumberLast4?: string;
        bankName?: string;
        metadata?: Record<string, unknown>;
    }): Promise<void>;
}
