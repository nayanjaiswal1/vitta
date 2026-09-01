import { Repository } from 'typeorm';
import { Transaction, Budget, Account } from '@database/entities';
import { ExportTransactionsDto } from './dto/export-transactions.dto';
import { ExportBudgetsDto } from './dto/export-budgets.dto';
import { ExportAnalyticsDto } from './dto/export-analytics.dto';
export declare class ExportService {
    private transactionRepository;
    private budgetRepository;
    private accountRepository;
    constructor(transactionRepository: Repository<Transaction>, budgetRepository: Repository<Budget>, accountRepository: Repository<Account>);
    exportTransactionsCSV(userId: string, filters: ExportTransactionsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportTransactionsExcel(userId: string, filters: ExportTransactionsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportTransactionsPDF(userId: string, filters: ExportTransactionsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportBudgetsCSV(userId: string, filters: ExportBudgetsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportBudgetsExcel(userId: string, filters: ExportBudgetsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportBudgetsPDF(userId: string, filters: ExportBudgetsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportAnalyticsCSV(userId: string, filters: ExportAnalyticsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportAnalyticsPDF(userId: string, filters: ExportAnalyticsDto): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportAccountsCSV(userId: string): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    exportAccountsPDF(userId: string): Promise<{
        buffer: Buffer;
        filename: string;
    }>;
    private getFilteredTransactions;
    private getFilteredBudgets;
    private getAnalyticsData;
    private generateCSV;
    private generateFilename;
}
