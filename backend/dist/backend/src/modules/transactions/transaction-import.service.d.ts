import { DataSource, Repository } from 'typeorm';
import { Transaction, Account, Tag } from '@database/entities';
import { DocumentProcessingRequest } from '@database/entities';
import { ParsedTransaction } from '../import/bank-statement-regex-parser.service';
import { TransactionsService } from './transactions.service';
export interface AccountValidationResult {
    isValid: boolean;
    confidence: number;
    warnings: string[];
    accountNumberMatch?: boolean;
    bankNameMatch?: boolean;
    suggestions?: {
        accountId: string;
        accountName: string;
        confidence: number;
    }[];
}
export interface DuplicateCheckResult {
    isDuplicate: boolean;
    duplicateId?: string;
    similarity: number;
    reason?: string;
}
export interface BulkImportTransaction extends ParsedTransaction {
    editedDescription?: string;
    editedAmount?: number;
    editedDate?: string;
    editedType?: 'debit' | 'credit';
    transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow';
    categoryId?: string;
    transferToAccountId?: string;
    tags?: string[];
    notes?: string;
    skip?: boolean;
    isSelfTransfer?: boolean;
    linkedTransactionIndex?: number;
    lendBorrowId?: string;
    groupTransactionId?: string;
}
export interface BulkImportRequest {
    userId: string;
    accountId: string;
    importLogId: string;
    transactions: BulkImportTransaction[];
    createStatementTag?: boolean;
    statementTagName?: string;
}
export interface BulkImportResult {
    imported: number;
    skipped: number;
    duplicates: number;
    errors: number;
    transactionIds: string[];
    tagId?: string;
    warnings: string[];
    selfTransferPairs: Array<{
        debitId: string;
        creditId: string;
    }>;
}
export declare class TransactionImportService {
    private transactionRepository;
    private accountRepository;
    private tagRepository;
    private documentProcessingRequestRepository;
    private readonly dataSource;
    private readonly transactionsService;
    private readonly logger;
    constructor(transactionRepository: Repository<Transaction>, accountRepository: Repository<Account>, tagRepository: Repository<Tag>, documentProcessingRequestRepository: Repository<DocumentProcessingRequest>, dataSource: DataSource, transactionsService: TransactionsService);
    validateAccountMatch(accountId: string, parsedAccountNumber: string, parsedBankName: string, userId: string): Promise<AccountValidationResult>;
    checkDuplicate(userId: string, accountId: string, transaction: BulkImportTransaction, statementId?: string): Promise<DuplicateCheckResult>;
    detectSelfTransfers(userId: string, transactions: BulkImportTransaction[]): Promise<Map<number, number>>;
    bulkImport(request: BulkImportRequest): Promise<BulkImportResult>;
    private normalizeAccountNumber;
    private calculateAccountMatchConfidence;
    private calculateStringSimilarity;
    private levenshteinDistance;
    private isTransferDescription;
    private descriptionsMatchTransfer;
    private determineTransactionType;
    private generateRandomColor;
}
