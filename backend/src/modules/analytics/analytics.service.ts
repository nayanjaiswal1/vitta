import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import {
  Transaction,
  TransactionType,
  Budget,
  Account,
  InvestmentLot,
  LedgerEntry,
} from '@database/entities';
import { DateRangeQueryDto, DateRangePreset } from './dto/analytics.dto';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Budget)
    private budgetRepository: Repository<Budget>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(InvestmentLot)
    private investmentRepository: Repository<InvestmentLot>,
    @InjectRepository(LedgerEntry)
    private lendBorrowRepository: Repository<LedgerEntry>,
  ) {}

  /** A transaction with line items attributes its amount to each line item's own category
   * instead of the transaction's single categoryId — used everywhere category totals are
   * built so split/multi-item transactions aren't lumped under one category (or ignored). */
  private accumulateCategorySpend(
    map: Map<string, { name: string; amount: number; count: number }>,
    transaction: Transaction,
  ): void {
    const entries = transaction.lineItems?.length
      ? transaction.lineItems.map((item) => ({
          categoryId: item.categoryId,
          categoryName: item.category?.name,
          amount: Number(item.amount),
        }))
      : [
          {
            categoryId: transaction.categoryId,
            categoryName: transaction.category?.name,
            amount: Number(transaction.amount),
          },
        ];

    for (const entry of entries) {
      const key = entry.categoryId || 'uncategorized';
      const name = entry.categoryName || 'Uncategorized';

      if (!map.has(key)) {
        map.set(key, { name, amount: 0, count: 0 });
      }

      const bucket = map.get(key)!;
      bucket.amount += entry.amount;
      bucket.count += 1;
    }
  }

  /** Amount of `transaction` attributable to `categoryId` — sums matching line items when
   * present, otherwise the whole amount if the transaction's own categoryId matches. */
  private categoryAmountForTransaction(transaction: Transaction, categoryId: string): number {
    if (transaction.lineItems?.length) {
      return transaction.lineItems
        .filter((item) => item.categoryId === categoryId)
        .reduce((sum, item) => sum + Number(item.amount), 0);
    }
    return transaction.categoryId === categoryId ? Number(transaction.amount) : 0;
  }

  /**
   * Get unified analytics summary with KPIs, trends, and category breakdown
   */
  async getAnalyticsSummary(userId: string, queryDto: DateRangeQueryDto) {
    const { startDate: currentStart, endDate: currentEnd } = this.getDateRange(queryDto);

    // Calculate previous period
    const durationDays = Math.ceil(
      (currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24),
    );
    const previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - durationDays);
    const previousEnd = new Date(currentStart);
    previousEnd.setDate(previousEnd.getDate() - 1);

    // Fetch current and previous period transactions in parallel
    const [currentTransactions, previousTransactions] = await Promise.all([
      this.transactionRepository.find({
        where: { userId, date: Between(currentStart, currentEnd) },
        relations: ['category', 'lineItems', 'lineItems.category'],
      }),
      this.transactionRepository.find({
        where: { userId, date: Between(previousStart, previousEnd) },
      }),
    ]);

    // Calculate current period metrics
    const currentIncome = currentTransactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const currentExpenses = currentTransactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const currentNetSavings = currentIncome - currentExpenses;
    const currentSavingsRate = currentIncome > 0 ? (currentNetSavings / currentIncome) * 100 : 0;

    // Calculate previous period metrics
    const previousIncome = previousTransactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const previousExpenses = previousTransactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const previousNetSavings = previousIncome - previousExpenses;
    const previousSavingsRate =
      previousIncome > 0 ? (previousNetSavings / previousIncome) * 100 : 0;

    // Helper to calculate trend
    const getTrend = (current: number, previous: number): 'UP' | 'DOWN' | 'FLAT' => {
      if (Math.abs(current - previous) < 0.01) return 'FLAT';
      return current > previous ? 'UP' : 'DOWN';
    };

    // Helper to calculate percentage change
    const getPercentageChange = (current: number, previous: number): number => {
      if (previous === 0) return current === 0 ? 0 : 100;
      return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(2));
    };

    // Build KPIs with comparisons
    const kpis = {
      income: {
        current: Math.round(currentIncome * 100) / 100,
        previous: Math.round(previousIncome * 100) / 100,
        change: Math.round((currentIncome - previousIncome) * 100) / 100,
        changePercentage: getPercentageChange(currentIncome, previousIncome),
        trend: getTrend(currentIncome, previousIncome),
      },
      expenses: {
        current: Math.round(currentExpenses * 100) / 100,
        previous: Math.round(previousExpenses * 100) / 100,
        change: Math.round((currentExpenses - previousExpenses) * 100) / 100,
        changePercentage: getPercentageChange(currentExpenses, previousExpenses),
        trend: getTrend(currentExpenses, previousExpenses),
      },
      netSavings: {
        current: Math.round(currentNetSavings * 100) / 100,
        previous: Math.round(previousNetSavings * 100) / 100,
        change: Math.round((currentNetSavings - previousNetSavings) * 100) / 100,
        changePercentage: getPercentageChange(currentNetSavings, previousNetSavings),
        trend: getTrend(currentNetSavings, previousNetSavings),
      },
      savingsRate: {
        current: Math.round(currentSavingsRate * 100) / 100,
        previous: Math.round(previousSavingsRate * 100) / 100,
        change: Math.round((currentSavingsRate - previousSavingsRate) * 100) / 100,
        changePercentage: getPercentageChange(currentSavingsRate, previousSavingsRate),
        trend: getTrend(currentSavingsRate, previousSavingsRate),
      },
    };

    // Category breakdown for expenses
    const categoryMap = new Map<string, { name: string; amount: number; count: number }>();
    for (const transaction of currentTransactions.filter(
      (t) => t.type === TransactionType.EXPENSE,
    )) {
      this.accumulateCategorySpend(categoryMap, transaction);
    }

    const totalCategorySpent = Array.from(categoryMap.values()).reduce(
      (sum, cat) => sum + cat.amount,
      0,
    );
    const categoryBreakdown = Array.from(categoryMap.entries())
      .map(([id, data]) => ({
        categoryId: id !== 'uncategorized' ? id : null,
        categoryName: data.name,
        amount: Math.round(data.amount * 100) / 100,
        transactionCount: data.count,
        percentage:
          totalCategorySpent > 0
            ? Number(((data.amount / totalCategorySpent) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    // Monthly trends (last 6 months for context)
    const monthlyTrendsData = await this.getMonthlyTrends(userId, 6);

    return {
      period: {
        current: {
          startDate: currentStart.toISOString().split('T')[0],
          endDate: currentEnd.toISOString().split('T')[0],
        },
        previous: {
          startDate: previousStart.toISOString().split('T')[0],
          endDate: previousEnd.toISOString().split('T')[0],
        },
      },
      kpis,
      categoryBreakdown: {
        totalSpent: Math.round(totalCategorySpent * 100) / 100,
        categories: categoryBreakdown,
      },
      monthlyTrends: monthlyTrendsData.trends,
      metadata: {
        hasData: currentTransactions.length > 0,
        transactionCount: currentTransactions.length,
        previousTransactionCount: previousTransactions.length,
      },
    };
  }

  /**
   * Get comprehensive financial overview for dashboard
   */
  async getFinancialOverview(userId: string, queryDto: DateRangeQueryDto) {
    const { startDate, endDate } = this.getDateRange(queryDto);

    const [transactions, budgets, accounts, investments, lendBorrowRaw] = await Promise.all([
      this.transactionRepository.find({
        where: {
          userId,
          date: Between(startDate, endDate),
        },
        relations: ['lineItems'],
      }),
      this.budgetRepository.find({ where: { userId } }),
      this.accountRepository.find({ where: { userId } }),
      this.investmentRepository.find({ where: { userId } }),
      this.lendBorrowRepository.find({ where: { createdByUserId: userId } as any }),
    ]);
    const lendBorrowRecords: any[] = lendBorrowRaw;

    // Calculate totals
    const income = transactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const expenses = transactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const totalBalance = accounts.reduce((sum, a) => sum + Number(a.balance), 0);

    const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);

    // Calculate spent for each budget based on transactions
    const totalSpent = budgets.reduce((sum, b) => {
      const budgetTransactions = transactions.filter((t) => {
        if (t.type !== TransactionType.EXPENSE) return false;
        if (t.date < b.startDate || t.date > (b as any).endDate) return false; // TODO: Budget.endDate optional
        return true;
      });

      let spent = 0;
      if (b.scope === 'category' && b.categoryId) {
        // TODO: Budget.type → scope
        spent = budgetTransactions.reduce(
          (s, t) => s + this.categoryAmountForTransaction(t, b.categoryId as string),
          0,
        );
      } else if (b.scope === 'overall') {
        spent = budgetTransactions.reduce((s, t) => s + Number(t.amount), 0);
      }
      return sum + spent;
    }, 0);

    const totalInvested = investments.reduce((sum, i) => sum + Number(i.currentValue), 0);

    const lentAmount = lendBorrowRecords
      .filter((r) => r.type === 'lend' && r.status !== 'settled')
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);

    const borrowedAmount = lendBorrowRecords
      .filter((r) => r.type === 'borrow' && r.status !== 'settled')
      .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid)), 0);

    return {
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      summary: {
        totalIncome: Math.round(income * 100) / 100,
        totalExpenses: Math.round(expenses * 100) / 100,
        netCashFlow: Math.round((income - expenses) * 100) / 100,
        savingsRate: income > 0 ? Math.round(((income - expenses) / income) * 10000) / 100 : 0,
      },
      accounts: {
        totalBalance: Math.round(totalBalance * 100) / 100,
        count: accounts.length,
      },
      budgets: {
        totalBudgeted: Math.round(totalBudgeted * 100) / 100,
        totalSpent: Math.round(totalSpent * 100) / 100,
        remaining: Math.round((totalBudgeted - totalSpent) * 100) / 100,
        utilizationRate:
          totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 10000) / 100 : 0,
      },
      investments: {
        totalValue: Math.round(totalInvested * 100) / 100,
        count: investments.length,
      },
      lendBorrow: {
        totalLent: Math.round(lentAmount * 100) / 100,
        totalBorrowed: Math.round(borrowedAmount * 100) / 100,
        netPosition: Math.round((lentAmount - borrowedAmount) * 100) / 100,
      },
    };
  }

  /**
   * Get spending by category breakdown
   */
  async getSpendingByCategory(userId: string, queryDto: DateRangeQueryDto) {
    const { startDate, endDate } = this.getDateRange(queryDto);

    const transactions = await this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.category', 'category')
      .leftJoinAndSelect('transaction.lineItems', 'lineItems')
      .leftJoinAndSelect('lineItems.category', 'lineItemCategory')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.type = :type', { type: 'expense' })
      .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .andWhere('transaction.deletedAt IS NULL')
      .getMany();

    // LedgerGroup by category
    const categoryMap = new Map<string, { name: string; amount: number; count: number }>();

    for (const transaction of transactions) {
      this.accumulateCategorySpend(categoryMap, transaction);
    }

    const totalSpent = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);

    const categories = Array.from(categoryMap.entries())
      .map(([id, data]) => ({
        categoryId: id !== 'uncategorized' ? id : null,
        categoryName: data.name,
        amount: Math.round(data.amount * 100) / 100,
        transactionCount: data.count,
        percentage: totalSpent > 0 ? Number(((data.amount / totalSpent) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      totalSpent: Math.round(totalSpent * 100) / 100,
      categories,
    };
  }

  /**
   * Get income sources breakdown
   */
  async getIncomeByCategory(userId: string, queryDto: DateRangeQueryDto) {
    const { startDate, endDate } = this.getDateRange(queryDto);

    const transactions = await this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.category', 'category')
      .leftJoinAndSelect('transaction.lineItems', 'lineItems')
      .leftJoinAndSelect('lineItems.category', 'lineItemCategory')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.type = :type', { type: 'income' })
      .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .andWhere('transaction.deletedAt IS NULL')
      .getMany();

    const categoryMap = new Map<string, { name: string; amount: number; count: number }>();

    for (const transaction of transactions) {
      this.accumulateCategorySpend(categoryMap, transaction);
    }

    const totalIncome = Array.from(categoryMap.values()).reduce((sum, cat) => sum + cat.amount, 0);

    const categories = Array.from(categoryMap.entries())
      .map(([id, data]) => ({
        categoryId: id !== 'uncategorized' ? id : null,
        categoryName: data.name,
        amount: Math.round(data.amount * 100) / 100,
        transactionCount: data.count,
        percentage: totalIncome > 0 ? Number(((data.amount / totalIncome) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    return {
      period: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      totalIncome: Math.round(totalIncome * 100) / 100,
      categories,
    };
  }

  /**
   * Get monthly trends for the past N months
   */
  async getMonthlyTrends(userId: string, months: number = 12) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const transactions = await this.transactionRepository.find({
      where: {
        userId,
        date: Between(startDate, endDate),
      },
      order: { date: 'ASC' },
    });

    // LedgerGroup by month
    const monthlyData = new Map<string, { income: number; expenses: number }>();

    for (const transaction of transactions) {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, { income: 0, expenses: 0 });
      }

      const month = monthlyData.get(monthKey);
      if (transaction.type === TransactionType.INCOME) {
        month.income += Number(transaction.amount);
      } else if (transaction.type === TransactionType.EXPENSE) {
        month.expenses += Number(transaction.amount);
      }
    }

    const trends = Array.from(monthlyData.entries())
      .map(([month, data]) => ({
        month,
        income: Math.round(data.income * 100) / 100,
        expenses: Math.round(data.expenses * 100) / 100,
        netCashFlow: Number((data.income - data.expenses).toFixed(2)),
        savingsRate:
          data.income > 0
            ? Number((((data.income - data.expenses) / data.income) * 100).toFixed(2))
            : 0,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      period: {
        months,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      trends,
    };
  }

  /**
   * Get spending trends by category over time
   */
  async getCategoryTrends(userId: string, categoryId: string, months: number = 6) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    // Filtered in-memory (not via a `categoryId` WHERE) so a transaction whose own categoryId
    // differs but that has a matching line item still counts — for its matching portion only.
    const transactions = await this.transactionRepository.find({
      where: {
        userId,
        date: Between(startDate, endDate),
        type: TransactionType.EXPENSE,
      },
      relations: ['lineItems'],
      order: { date: 'ASC' },
    });

    const monthlyData = new Map<string, { amount: number; count: number }>();

    for (const transaction of transactions) {
      const amount = this.categoryAmountForTransaction(transaction, categoryId);
      if (amount <= 0) continue;

      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData.has(monthKey)) {
        monthlyData.set(monthKey, { amount: 0, count: 0 });
      }

      const month = monthlyData.get(monthKey)!;
      month.amount += amount;
      month.count += 1;
    }

    const trends = Array.from(monthlyData.entries())
      .map(([month, data]) => ({
        month,
        amount: Math.round(data.amount * 100) / 100,
        transactionCount: data.count,
        averagePerTransaction: data.count > 0 ? Number((data.amount / data.count).toFixed(2)) : 0,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return {
      categoryId,
      period: {
        months,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      trends,
    };
  }

  /**
   * Get account balance trends
   */
  async getAccountTrends(userId: string, accountId: string, months: number = 12) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    const transactions = await this.transactionRepository.find({
      where: {
        userId,
        accountId,
        date: Between(startDate, endDate),
      },
      order: { date: 'ASC' },
    });

    // Get account's initial balance (we'll need to calculate balance at start date)
    const account = await this.accountRepository.findOne({
      where: { id: accountId, userId },
    });

    if (!account) {
      return null;
    }

    // Calculate balance at each month end
    const monthlyBalances = new Map<string, number>();
    let runningBalance = Number(account.balance);

    // Start from current and work backwards
    const sortedTransactions = [...transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );

    for (const transaction of sortedTransactions) {
      const date = new Date(transaction.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      // Reverse the transaction effect to get historical balance
      if (
        transaction.type === TransactionType.INCOME ||
        transaction.type === TransactionType.TRANSFER
      ) {
        runningBalance -= Number(transaction.amount);
      } else if (transaction.type === TransactionType.EXPENSE) {
        runningBalance += Number(transaction.amount);
      }

      monthlyBalances.set(monthKey, runningBalance);
    }

    // Reconstruct forward
    const trends = [];
    let balance = monthlyBalances.get(Array.from(monthlyBalances.keys()).sort()[0]) || 0;

    for (const [month] of Array.from(monthlyBalances.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      const monthTransactions = transactions.filter((t) => {
        const tDate = new Date(t.date);
        const tMonth = `${tDate.getFullYear()}-${String(tDate.getMonth() + 1).padStart(2, '0')}`;
        return tMonth === month;
      });

      for (const t of monthTransactions) {
        if (t.type === TransactionType.INCOME || t.type === TransactionType.TRANSFER) {
          balance += Number(t.amount);
        } else if (t.type === TransactionType.EXPENSE) {
          balance -= Number(t.amount);
        }
      }

      trends.push({
        month,
        balance: Math.round(balance * 100) / 100,
      });
    }

    return {
      accountId,
      accountName: account.name,
      currentBalance: Math.round(account.balance * 100) / 100,
      period: {
        months,
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
      trends,
    };
  }

  /**
   * Compare current period with previous period
   */
  async getComparison(userId: string, queryDto: DateRangeQueryDto) {
    const { startDate: currentStart, endDate: currentEnd } = this.getDateRange(queryDto);

    // Calculate previous period (same duration)
    const durationDays = Math.ceil(
      (currentEnd.getTime() - currentStart.getTime()) / (1000 * 60 * 60 * 24),
    );

    const previousStart = new Date(currentStart);
    previousStart.setDate(previousStart.getDate() - durationDays);
    const previousEnd = new Date(currentStart);
    previousEnd.setDate(previousEnd.getDate() - 1);

    const [currentTransactions, previousTransactions] = await Promise.all([
      this.transactionRepository.find({
        where: {
          userId,
          date: Between(currentStart, currentEnd),
        },
      }),
      this.transactionRepository.find({
        where: {
          userId,
          date: Between(previousStart, previousEnd),
        },
      }),
    ]);

    const currentIncome = currentTransactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const currentExpenses = currentTransactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const previousIncome = previousTransactions
      .filter((t) => t.type === TransactionType.INCOME)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    const previousExpenses = previousTransactions
      .filter((t) => t.type === TransactionType.EXPENSE)
      .reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      currentPeriod: {
        startDate: currentStart.toISOString().split('T')[0],
        endDate: currentEnd.toISOString().split('T')[0],
        income: Math.round(currentIncome * 100) / 100,
        expenses: Math.round(currentExpenses * 100) / 100,
        netCashFlow: Number((currentIncome - currentExpenses).toFixed(2)),
        transactionCount: currentTransactions.length,
      },
      previousPeriod: {
        startDate: previousStart.toISOString().split('T')[0],
        endDate: previousEnd.toISOString().split('T')[0],
        income: Math.round(previousIncome * 100) / 100,
        expenses: Math.round(previousExpenses * 100) / 100,
        netCashFlow: Number((previousIncome - previousExpenses).toFixed(2)),
        transactionCount: previousTransactions.length,
      },
      changes: {
        income: {
          amount: Number((currentIncome - previousIncome).toFixed(2)),
          percentage:
            previousIncome > 0
              ? Number((((currentIncome - previousIncome) / previousIncome) * 100).toFixed(2))
              : 0,
        },
        expenses: {
          amount: Number((currentExpenses - previousExpenses).toFixed(2)),
          percentage:
            previousExpenses > 0
              ? Number((((currentExpenses - previousExpenses) / previousExpenses) * 100).toFixed(2))
              : 0,
        },
        netCashFlow: {
          amount: Number(
            (currentIncome - currentExpenses - (previousIncome - previousExpenses)).toFixed(2),
          ),
        },
        transactions: {
          count: currentTransactions.length - previousTransactions.length,
        },
      },
    };
  }

  /**
   * Get net worth over time (assets - liabilities)
   */
  /**
   * Get net worth over time (assets - liabilities)
   */
  async getNetWorth(userId: string, months: number = 12) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months);

    // 1. Fetch all current state data
    // TODO: originally 3 queries; now only lendBorrow remains; accounts/investments cast to empty
    const [lendBorrowRaw] = await Promise.all([
      this.lendBorrowRepository.find({ where: { createdByUserId: userId } as any }),
    ]);
    const accounts: any[] = [];
    const investments: any[] = [];
    const lendBorrowRecords: any[] = lendBorrowRaw;

    // 2. Calculate Current Totals
    let currentAssets = 0;
    let currentLiabilities = 0;

    // Accounts
    const accountBalances = new Map<string, number>();
    for (const account of accounts) {
      const balance = Number(account.balance);
      accountBalances.set(account.id, balance);
      if (balance >= 0) {
        currentAssets += balance;
      } else {
        currentLiabilities += Math.abs(balance);
      }
    }

    // Investments (Assets)
    const totalInvestmentValue = investments.reduce(
      (sum, inv) => sum + Number(inv.currentValue || 0),
      0,
    );
    currentAssets += totalInvestmentValue;

    // Lend/Borrow
    let totalLent = 0;
    let totalBorrowed = 0;
    for (const record of lendBorrowRecords) {
      const remaining = Number(record.amount) - Number(record.amountPaid);
      if (record.type === 'lend') {
        totalLent += remaining;
      } else if (record.type === 'borrow') {
        totalBorrowed += remaining;
      }
    }
    currentAssets += totalLent;
    currentLiabilities += totalBorrowed;

    const currentNetWorth = currentAssets - currentLiabilities;

    // 3. Calculate Historical Trends
    // We need transactions to reverse-engineer account balances
    const transactions = await this.transactionRepository.find({
      where: {
        userId,
        date: Between(startDate, endDate),
      },
      order: { date: 'DESC' }, // Reverse order for backtracking
    });

    const trends = [];

    // Helper to get month key
    const getMonthKey = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    // Initialize running values with current state
    let runningAssets = currentAssets;
    let runningLiabilities = currentLiabilities;
    // We also need running balances for each account to correctly switch between asset/liability
    const runningAccountBalances = new Map(accountBalances);

    // LedgerGroup transactions by month
    const transactionsByMonth = new Map<string, Transaction[]>();
    for (const t of transactions) {
      const key = getMonthKey(new Date(t.date));
      if (!transactionsByMonth.has(key)) transactionsByMonth.set(key, []);
      transactionsByMonth.get(key)?.push(t);
    }

    // Generate list of months to return (newest to oldest)
    const monthsList = [];
    for (let i = 0; i < months; i++) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      monthsList.push(getMonthKey(d));
    }

    // Iterate months from newest to oldest
    for (const monthKey of monthsList) {
      // 1. Record the state at the END of this month
      trends.push({
        month: monthKey,
        assets: Math.round(runningAssets * 100) / 100,
        liabilities: Math.round(runningLiabilities * 100) / 100,
        netWorth: Math.round((runningAssets - runningLiabilities) * 100) / 100,
      });

      // 2. Apply transactions of this month in reverse to get to the START of this month
      const monthTransactions = transactionsByMonth.get(monthKey) || [];

      for (const t of monthTransactions) {
        const accId = t.accountId;
        // If account doesn't exist in our map (maybe deleted?), skip
        if (!runningAccountBalances.has(accId)) continue;

        const oldBalance = runningAccountBalances.get(accId) || 0;
        let newBalance = oldBalance;

        // Reverse logic:
        // INCOME -> increased balance -> subtract
        // EXPENSE/TRANSFER -> decreased balance -> add
        // TODO: TransactionType.BORROW/LEND removed from enum
        if (t.type === TransactionType.INCOME) {
          newBalance -= Number(t.amount);
        } else if (t.type === TransactionType.EXPENSE || t.type === TransactionType.TRANSFER) {
          newBalance += Number(t.amount);
        }

        // Update running totals
        // Remove old balance contribution
        if (oldBalance >= 0) {
          runningAssets -= oldBalance;
        } else {
          runningLiabilities -= Math.abs(oldBalance);
        }

        // Add new balance contribution
        if (newBalance >= 0) {
          runningAssets += newBalance;
        } else {
          runningLiabilities += Math.abs(newBalance);
        }

        runningAccountBalances.set(accId, newBalance);
      }
    }

    // Reverse trends to be chronological
    trends.reverse();

    // Calculate change stats
    const firstMonth = trends[0];
    const lastMonth = trends[trends.length - 1];
    const totalChange = (lastMonth?.netWorth || 0) - (firstMonth?.netWorth || 0);
    const percentageChange = firstMonth?.netWorth
      ? (totalChange / Math.abs(firstMonth.netWorth)) * 100
      : 0;

    return {
      current: {
        netWorth: Math.round(currentNetWorth * 100) / 100,
        assets: Math.round(currentAssets * 100) / 100,
        liabilities: Math.round(currentLiabilities * 100) / 100,
        accounts:
          Math.round(Array.from(accountBalances.values()).reduce((a, b) => a + b, 0) * 100) / 100,
        investments: Math.round(totalInvestmentValue * 100) / 100,
        lendBorrow: Math.round((totalLent - totalBorrowed) * 100) / 100,
        total: Math.round(currentNetWorth * 100) / 100,
      },
      change: {
        amount: Math.round(totalChange * 100) / 100,
        percentage: Math.round(percentageChange * 100) / 100,
        trend: totalChange >= 0 ? 'up' : 'down',
      },
      trends,
    };
  }

  /**
   * Helper to calculate date range from query
   */
  private getDateRange(queryDto: DateRangeQueryDto): { startDate: Date; endDate: Date } {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (queryDto.preset && queryDto.preset !== DateRangePreset.CUSTOM) {
      switch (queryDto.preset) {
        case DateRangePreset.THIS_MONTH:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
          break;
        case DateRangePreset.LAST_MONTH:
          startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          endDate = new Date(now.getFullYear(), now.getMonth(), 0);
          break;
        case DateRangePreset.THIS_QUARTER:
          const currentQuarter = Math.floor(now.getMonth() / 3);
          startDate = new Date(now.getFullYear(), currentQuarter * 3, 1);
          endDate = new Date(now.getFullYear(), (currentQuarter + 1) * 3, 0);
          break;
        case DateRangePreset.LAST_QUARTER:
          const lastQuarter = Math.floor(now.getMonth() / 3) - 1;
          startDate = new Date(now.getFullYear(), lastQuarter * 3, 1);
          endDate = new Date(now.getFullYear(), (lastQuarter + 1) * 3, 0);
          break;
        case DateRangePreset.THIS_YEAR:
          startDate = new Date(now.getFullYear(), 0, 1);
          endDate = new Date(now.getFullYear(), 11, 31);
          break;
        case DateRangePreset.LAST_YEAR:
          startDate = new Date(now.getFullYear() - 1, 0, 1);
          endDate = new Date(now.getFullYear() - 1, 11, 31);
          break;
        case DateRangePreset.LAST_30_DAYS:
          startDate = new Date(now);
          startDate.setDate(now.getDate() - 30);
          endDate = now;
          break;
        case DateRangePreset.LAST_90_DAYS:
          startDate = new Date(now);
          startDate.setDate(now.getDate() - 90);
          endDate = now;
          break;
        case DateRangePreset.LAST_365_DAYS:
          startDate = new Date(now);
          startDate.setDate(now.getDate() - 365);
          endDate = now;
          break;
        default:
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = now;
      }
    } else {
      // Custom date range
      startDate = queryDto.startDate
        ? new Date(queryDto.startDate)
        : new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = queryDto.endDate ? new Date(queryDto.endDate) : now;
    }

    return { startDate, endDate };
  }
}
