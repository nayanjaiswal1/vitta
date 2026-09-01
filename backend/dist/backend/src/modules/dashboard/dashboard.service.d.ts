import { Repository } from 'typeorm';
import { Transaction } from '../../database/entities/transaction.entity';
import { Category } from '../../database/entities/category.entity';
import { Reminder } from '../../database/entities/reminder.entity';
import { Budget } from '../../database/entities/budget.entity';
export interface CategoryStat {
    categoryId: string;
    categoryName: string;
    amount: number;
    percentage: number;
    count: number;
}
export interface Bill {
    id: string;
    name: string;
    amount: number;
    dueDate: string;
    isPaid: boolean;
    categoryId?: string;
}
export interface Goal {
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    deadline: string;
    status: 'on_track' | 'behind' | 'achieved';
}
export interface CashFlowData {
    date: string;
    income: number;
    expenses: number;
    balance: number;
}
export declare class DashboardService {
    private transactionRepository;
    private categoryRepository;
    private reminderRepository;
    private budgetRepository;
    constructor(transactionRepository: Repository<Transaction>, categoryRepository: Repository<Category>, reminderRepository: Repository<Reminder>, budgetRepository: Repository<Budget>);
    getCategoryStats(userId: string, startDate: Date, endDate: Date): Promise<CategoryStat[]>;
    getBills(userId: string): Promise<Bill[]>;
    getGoals(userId: string): Promise<Goal[]>;
    getCashFlow(userId: string, period?: 'week' | 'month' | 'year'): Promise<CashFlowData[]>;
    getDashboardSummary(userId: string): Promise<{
        categoryStats: CategoryStat[];
        bills: Bill[];
        goals: Goal[];
        cashFlow: CashFlowData[];
        summary: {
            totalIncome: number;
            totalExpenses: number;
            netSavings: number;
            savingsRate: number;
        };
    }>;
}
