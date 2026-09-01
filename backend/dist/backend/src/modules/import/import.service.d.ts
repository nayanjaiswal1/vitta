import { Repository, DataSource } from 'typeorm';
import { ImportLog, Transaction, ImportStatus, ImportSourceKind, User, Account } from '@database/entities';
declare const ImportType: typeof ImportSourceKind;
type ImportType = ImportSourceKind;
import { CreateImportDto, ParseFileDto, ConfirmImportDto } from './dto/import.dto';
import { BankStatementParserService } from './bank-statement-parser.service';
import { AccountMatchingService } from '../accounts/account-matching.service';
export interface ParsedTransaction {
    date: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    categoryId?: string;
}
export interface RowMappingConfig {
    dateColumn?: string;
    descriptionColumn?: string;
    amountColumn?: string;
    typeColumn?: string;
}
export interface ParsedFileResult {
    transactions: ParsedTransaction[];
    method: string;
    suggestedAccount: Account | {
        isNew: true;
        accountNumber?: string;
        bankName?: string;
        confidence?: number;
    } | null;
}
export declare class ImportService {
    private importLogRepository;
    private transactionRepository;
    private accountRepository;
    private dataSource;
    private readonly bankStatementParserService;
    private readonly accountMatchingService;
    private readonly logger;
    constructor(importLogRepository: Repository<ImportLog>, transactionRepository: Repository<Transaction>, accountRepository: Repository<Account>, dataSource: DataSource, bankStatementParserService: BankStatementParserService, accountMatchingService: AccountMatchingService);
    createImportLog(userId: string, createDto: CreateImportDto): Promise<ImportLog>;
    parseFile(user: User, parseDto: ParseFileDto): Promise<{
        success: boolean;
        transactionCount: number;
        transactions: ParsedTransaction[];
        preview: ParsedTransaction[];
        method: string;
        suggestedAccount: Account | {
            isNew: true;
            accountNumber?: string;
            bankName?: string;
            confidence?: number;
        };
    }>;
    confirmImport(userId: string, confirmDto: ConfirmImportDto): Promise<{
        importId: string;
        status: ImportStatus;
        totalRecords: number;
        successfulRecords: number;
        failedRecords: number;
        failedTransactions: {
            row?: number;
            code: string;
            message: string;
        }[];
    }>;
    getImportHistory(userId: string, status?: ImportStatus, type?: ImportType): Promise<ImportLog[]>;
    getImportDetails(userId: string, importId: string): Promise<{
        importLog: ImportLog;
        transactions: Transaction[];
        sampleTransactions: Transaction[];
    }>;
    deleteImport(userId: string, importId: string): Promise<{
        message: string;
    }>;
    private parseCSV;
    private parseExcel;
    private findHeaderRow;
    private parsePDF;
    private mapRowToTransaction;
    private parseDate;
    private handleMdyFormat;
    private handleYmdFormat;
    private handleDmyFormat;
    private normalizeYear;
    private createValidDate;
}
export {};
