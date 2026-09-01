import { Repository } from 'typeorm';
import { Transaction, Budget, InvestmentLot, Account, LedgerEntry, Report } from '@database/entities';
interface ReportData {
    summary: Record<string, any>;
    details: any;
    charts?: any[];
    metadata: {
        generatedAt: Date;
        dataRange: {
            start: Date;
            end: Date;
        };
        recordCount: number;
    };
}
export declare class ReportGeneratorService {
    private transactionRepository;
    private budgetRepository;
    private investmentRepository;
    private accountRepository;
    private groupTransactionRepository;
    private readonly logger;
    constructor(transactionRepository: Repository<Transaction>, budgetRepository: Repository<Budget>, investmentRepository: Repository<InvestmentLot>, accountRepository: Repository<Account>, groupTransactionRepository: Repository<LedgerEntry>);
    generateReportData(report: Report, userId: string): Promise<ReportData>;
    private getDateRange;
    private generateMonthlySummary;
    private generateTaxReport;
    private generateYearOverYearReport;
    private generateMonthOverMonthReport;
    private generateQuarterOverQuarterReport;
    private generateBudgetVsActualReport;
    private generateCategorySpendingReport;
    private generateInvestmentPerformanceReport;
    private generateGroupExpenseSettlementReport;
    private generateCashFlowReport;
    private generateNetWorthReport;
    private generateProfitLossReport;
    private generateCustomReport;
    private getTransactions;
    private groupByCategory;
    private applyMetrics;
    private applyGrouping;
}
export {};
