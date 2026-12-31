import { Injectable } from '@nestjs/common';
import { countedFrom } from '../transactions/date-window';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Transaction } from '../../database/entities/transaction.entity';
import { TransactionType } from '../../database/entities/enums';
import { Category } from '../../database/entities/category.entity';
import { Reminder } from '../../database/entities/reminder.entity';
import { BudgetsService } from '../budgets/budgets.service';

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
    @InjectRepository(Reminder)
    private reminderRepository: Repository<Reminder>,
    private readonly budgetsService: BudgetsService,
  ) {}

  /**
   * Get category spending statistics
   */
  async getCategoryStats(userId: string, startDate: Date, endDate: Date): Promise<CategoryStat[]> {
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
        startDate: await countedFrom(this.transactionRepository.manager, userId, startDate),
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
        dueDate: Between(now, thirtyDaysFromNow),
        status: 'active',
      } as any,
      order: { dueDate: 'ASC' },
      take: 10,
    });

    return reminders.map((r) => ({
      id: r.id,
      name: r.title,
      amount: Number(r.amount) || 0,
      // A `date` column arrives as 'YYYY-MM-DD' text, whatever the entity type says.
      dueDate: String(r.dueDate),
      isPaid: r.status === 'completed',
      categoryId: r.categoryId,
    }));
  }

  /**
   * Goals are the user's active budgets: progress is what has been spent against the limit
   * (there is no separate goals table), and spending past the limit reads as "behind".
   */
  async getGoals(userId: string): Promise<Goal[]> {
    const budgets = await this.budgetsService.findAll(userId, { limit: 5 });

    return budgets.map((budget) => {
      const targetAmount = Number(budget.amount);
      const currentAmount = Number(budget.spent) || 0;
      return {
        id: budget.id,
        name: budget.name || 'Budget',
        targetAmount,
        currentAmount,
        deadline: budget.endDate ? new Date(budget.endDate).toISOString().split('T')[0] : '',
        status: currentAmount > targetAmount ? ('behind' as const) : ('on_track' as const),
      };
    });
  }

  /**
   * Get cash flow over time
   */
  async getCashFlow(
    userId: string,
    period: 'week' | 'month' | 'year' = 'month',
    from?: string,
    to?: string,
  ): Promise<CashFlowData[]> {
    const endDate = to ? new Date(to) : new Date();
    const startDate = from ? new Date(from) : new Date();

    // An explicit range (the dashboard's month filter) wins over the rolling period
    if (!(from && to)) {
      startDate.setDate(endDate.getDate() - { week: 7, month: 30, year: 365 }[period]);
    }

    const data = await this.transactionRepository
      .createQueryBuilder('t')
      // As text: the driver turns a DATE into local midnight, which JSON then shifts to UTC.
      .select("TO_CHAR(t.date, 'YYYY-MM-DD')", 'date')
      .addSelect("SUM(CASE WHEN t.type = 'income' THEN t.amount ELSE 0 END)", 'income')
      .addSelect("SUM(CASE WHEN t.type = 'expense' THEN t.amount ELSE 0 END)", 'expenses')
      .where('t.userId = :userId', { userId })
      .andWhere('t.date BETWEEN :startDate AND :endDate', {
        startDate: await countedFrom(this.transactionRepository.manager, userId, startDate),
        endDate: endDate.toISOString().split('T')[0],
      })
      .groupBy('t.date')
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
    const totalIncome = cashFlow.reduce((sum, d) => sum + d.income, 0) || 0;
    const totalExpenses = cashFlow.reduce((sum, d) => sum + d.expenses, 0) || 0;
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
