import { Repository } from 'typeorm';
import { Transaction, Budget, Account, InvestmentLot, LedgerEntry } from '@database/entities';
import { DateRangeQueryDto } from './dto/analytics.dto';
export declare class AnalyticsService {
    private transactionRepository;
    private budgetRepository;
    private accountRepository;
    private investmentRepository;
    private lendBorrowRepository;
    constructor(transactionRepository: Repository<Transaction>, budgetRepository: Repository<Budget>, accountRepository: Repository<Account>, investmentRepository: Repository<InvestmentLot>, lendBorrowRepository: Repository<LedgerEntry>);
    private accumulateCategorySpend;
    private categoryAmountForTransaction;
    getAnalyticsSummary(userId: string, queryDto: DateRangeQueryDto): Promise<{
        period: {
            current: {
                startDate: string;
                endDate: string;
            };
            previous: {
                startDate: string;
                endDate: string;
            };
        };
        kpis: {
            income: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            expenses: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            netSavings: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
            savingsRate: {
                current: number;
                previous: number;
                change: number;
                changePercentage: number;
                trend: "UP" | "DOWN" | "FLAT";
            };
        };
        categoryBreakdown: {
            totalSpent: number;
            categories: {
                categoryId: string;
                categoryName: string;
                amount: number;
                transactionCount: number;
                percentage: number;
            }[];
        };
        monthlyTrends: {
            month: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        }[];
        metadata: {
            hasData: boolean;
            transactionCount: number;
            previousTransactionCount: number;
        };
    }>;
    getFinancialOverview(userId: string, queryDto: DateRangeQueryDto): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        summary: {
            totalIncome: number;
            totalExpenses: number;
            netCashFlow: number;
            savingsRate: number;
        };
        accounts: {
            totalBalance: number;
            count: number;
        };
        budgets: {
            totalBudgeted: number;
            totalSpent: number;
            remaining: number;
            utilizationRate: number;
        };
        investments: {
            totalValue: number;
            count: number;
        };
        lendBorrow: {
            totalLent: number;
            totalBorrowed: number;
            netPosition: number;
        };
    }>;
    getSpendingByCategory(userId: string, queryDto: DateRangeQueryDto): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        totalSpent: number;
        categories: {
            categoryId: string;
            categoryName: string;
            amount: number;
            transactionCount: number;
            percentage: number;
        }[];
    }>;
    getIncomeByCategory(userId: string, queryDto: DateRangeQueryDto): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        totalIncome: number;
        categories: {
            categoryId: string;
            categoryName: string;
            amount: number;
            transactionCount: number;
            percentage: number;
        }[];
    }>;
    getMonthlyTrends(userId: string, months?: number): Promise<{
        period: {
            months: number;
            startDate: string;
            endDate: string;
        };
        trends: {
            month: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        }[];
    }>;
    getCategoryTrends(userId: string, categoryId: string, months?: number): Promise<{
        categoryId: string;
        period: {
            months: number;
            startDate: string;
            endDate: string;
        };
        trends: {
            month: string;
            amount: number;
            transactionCount: number;
            averagePerTransaction: number;
        }[];
    }>;
    getAccountTrends(userId: string, accountId: string, months?: number): Promise<{
        accountId: string;
        accountName: string;
        currentBalance: number;
        period: {
            months: number;
            startDate: string;
            endDate: string;
        };
        trends: any[];
    }>;
    getComparison(userId: string, queryDto: DateRangeQueryDto): Promise<{
        currentPeriod: {
            startDate: string;
            endDate: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            transactionCount: number;
        };
        previousPeriod: {
            startDate: string;
            endDate: string;
            income: number;
            expenses: number;
            netCashFlow: number;
            transactionCount: number;
        };
        changes: {
            income: {
                amount: number;
                percentage: number;
            };
            expenses: {
                amount: number;
                percentage: number;
            };
            netCashFlow: {
                amount: number;
            };
            transactions: {
                count: number;
            };
        };
    }>;
    getNetWorth(userId: string, months?: number): Promise<{
        current: {
            netWorth: number;
            assets: number;
            liabilities: number;
            accounts: number;
            investments: number;
            lendBorrow: number;
            total: number;
        };
        change: {
            amount: number;
            percentage: number;
            trend: string;
        };
        trends: any[];
    }>;
    private getDateRange;
}
