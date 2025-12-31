import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, Between } from 'typeorm';
import { Transaction, TransactionType } from '../../database/entities/transaction.entity';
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

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Reminder)
    private reminderRepository: Repository<Reminder>,
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
  ) {}

  /**
   * Get category spending statistics
   */
  async getCategoryStats(
    userId: string,
    startDate: Date,
    endDate: Date,
  ): Promise<CategoryStat[]> {
    const stats = await this.transactionRepository
      .createQueryBuilder('t')
      .select('t.categoryId', 'categoryId')
      .addSelect('c.name', 'categoryName')
      .addSelect('SUM(t.amount)', 'amount')
      .addSelect('COUNT(*)', 'count')
      .leftJoin(Category, 'c', 'c.id = t.categoryId')
      .where('t.userId = :userId', { userId })
      .andWhere('t.type = :type', { type: TransactionType.EXPENSE })
      .andWhere('t.date BETWEEN :startDate AND :endDate', {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      })
      .groupBy('t.categoryId, c.name')
      .orderBy('amount', 'DESC')
      .getRawMany();

    const total = stats.reduce((sum, s) => sum + Number(s.amount), 0);

    return stats.map((s) => ({
      categoryId: s.categoryId,
      categoryName: s.categoryName || 'Uncategorized',
      amount: Number(s.amount),
      percentage: total > 0 ? (Number(s.amount) / total) * 100 : 0,
      count: Number(s.count),
    }));
  }

  /**
   * Get upcoming bills (from reminders)
   */
  async getBills(userId: string): Promise<Bill[]> {
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const reminders = await this.reminderRepository.find({
      where: {
        userId,
        reminderDate: Between(now, thirtyDaysFromNow),
        isDismissed: false,
      },
      order: { reminderDate: 'ASC' },
      take: 10,
    });

    return reminders.map((r) => ({
      id: r.id,
      name: r.title,
      amount: r.amount || 0,
      dueDate: r.reminderDate.toISOString(),
      isPaid: false, // Reminders don't track payment status yet
      categoryId: undefined, // Could be enhanced to link to categories
    }));
  }

  /**
   * Get financial goals
   * Note: This requires a goals table which doesn't exist yet
   * For now, we'll use budgets as pseudo-goals
   */
  async getGoals(userId: string): Promise<Goal[]> {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth() + 1;

    // Get budgets that could represent savings goals
    const budgets = await this.budgetRepository.find({
      where: {
        userId,
        year: currentYear,
      },
      relations: ['category'],
      take: 5,
    });

    // Transform budgets into goals
    // This is a placeholder - ideally you'd create a separate Goals table
    return budgets.map((budget) => {
      const targetAmount = Number(budget.amount);
      // Calculate current amount spent against budget
      // In a real goals system, this would track progress toward savings
      const currentAmount = 0; // Placeholder

      return {
        id: budget.id,
        name: `${budget.category?.name || 'Budget'} Goal`,
        targetAmount,
        currentAmount,
        deadline: `${currentYear}-12-31`, // End of year
        status: 'on_track' as const,
      };
    });
  }

  /**
   * Get cash flow over time
   */
  async getCashFlow(
    userId: string,
    period: 'week' | 'month' | 'year' = 'month',
  ): Promise<CashFlowData[]> {
    const endDate = new Date();
    const startDate = new Date();

    // Set date range based on period
    if (period === 'week') {
      startDate.setDate(endDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setDate(endDate.getDate() - 30);
    } else {
      startDate.setDate(endDate.getDate() - 365);
    }

    const data = await this.transactionRepository
      .createQueryBuilder('t')
      .select('DATE(t.date)', 'date')
      .addSelect(
        "SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END)",
        'income',
      )
      .addSelect(
        "SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END)",
        'expenses',
      )
      .where('t.userId = :userId', { userId })
      .andWhere('t.date BETWEEN :startDate AND :endDate', {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      })
      .groupBy('DATE(t.date)')
      .orderBy('date', 'ASC')
      .getRawMany();

    let balance = 0;
    return data.map((d) => {
      const income = Number(d.income) || 0;
      const expenses = Number(d.expenses) || 0;
      balance += income - expenses;

      return {
        date: d.date,
        income,
        expenses,
        balance,
      };
    });
  }

  /**
   * Get dashboard summary
   */
  async getDashboardSummary(userId: string) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    const [categoryStats, bills, goals, cashFlow] = await Promise.all([
      this.getCategoryStats(userId, startOfMonth, endOfMonth),
      this.getBills(userId),
      this.getGoals(userId),
      this.getCashFlow(userId, 'month'),
    ]);

    // Calculate summary metrics
    const totalIncome =
      cashFlow.reduce((sum, d) => sum + d.income, 0) || 0;
    const totalExpenses =
      cashFlow.reduce((sum, d) => sum + d.expenses, 0) || 0;
    const netSavings = totalIncome - totalExpenses;

    return {
      categoryStats,
      bills,
      goals,
      cashFlow,
      summary: {
        totalIncome,
        totalExpenses,
        netSavings,
        savingsRate: totalIncome > 0 ? (netSavings / totalIncome) * 100 : 0,
      },
    };
  }
}
