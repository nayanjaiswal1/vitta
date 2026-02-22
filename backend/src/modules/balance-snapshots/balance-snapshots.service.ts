import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { AccountBalanceSnapshot } from '@database/entities/account-balance-snapshot.entity';
import { Account } from '@database/entities/account.entity';
import { Transaction, TransactionType } from '@database/entities';
import {
  UpsertBalanceSnapshotDto,
  BulkUpsertSnapshotDto,
} from './dto/balance-snapshot.dto';

@Injectable()
export class BalanceSnapshotsService {
  constructor(
    @InjectRepository(AccountBalanceSnapshot)
    private snapshotRepo: Repository<AccountBalanceSnapshot>,
    @InjectRepository(Account)
    private accountRepo: Repository<Account>,
    @InjectRepository(Transaction)
    private transactionRepo: Repository<Transaction>,
  ) {}

  async getMonthlyMatrix(userId: string, year: number, month: number) {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0); // last day of month

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];

    // Get user's active accounts
    const accounts = await this.accountRepo.find({
      where: { userId, isActive: true },
      order: { name: 'ASC' },
    });

    // Get all snapshots for the month
    const snapshots = await this.snapshotRepo.find({
      where: {
        userId,
        snapshotDate: Between(startStr as any, endStr as any),
      },
      order: { snapshotDate: 'ASC' },
    });

    // Build a map: accountId -> date -> snapshot
    const snapshotMap: Record<string, Record<string, AccountBalanceSnapshot>> = {};
    for (const snap of snapshots) {
      const dateKey = typeof snap.snapshotDate === 'string'
        ? snap.snapshotDate
        : new Date(snap.snapshotDate).toISOString().split('T')[0];
      if (!snapshotMap[snap.accountId]) {
        snapshotMap[snap.accountId] = {};
      }
      snapshotMap[snap.accountId][dateKey] = snap;
    }

    // Generate all dates of the month
    const daysInMonth = endDate.getDate();
    const dates: string[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month - 1, d);
      dates.push(date.toISOString().split('T')[0]);
    }

    return {
      accounts: accounts.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        icon: a.icon,
        color: a.color,
        currency: a.currency,
      })),
      dates,
      snapshots: snapshotMap,
    };
  }

  async upsertSnapshot(userId: string, dto: UpsertBalanceSnapshotDto) {
    // Verify account belongs to user
    const account = await this.accountRepo.findOne({
      where: { id: dto.accountId, userId },
    });
    if (!account) {
      throw new Error('Account not found');
    }

    // Find previous snapshot for this account (before this date)
    const previousSnapshot = await this.snapshotRepo.findOne({
      where: {
        userId,
        accountId: dto.accountId,
      },
      order: { snapshotDate: 'DESC' },
    });

    // Find the most recent snapshot BEFORE the given date
    const prevBefore = await this.snapshotRepo
      .createQueryBuilder('s')
      .where('s.userId = :userId', { userId })
      .andWhere('s.accountId = :accountId', { accountId: dto.accountId })
      .andWhere('s.snapshotDate < :date', { date: dto.date })
      .orderBy('s.snapshotDate', 'DESC')
      .getOne();

    // Upsert the snapshot
    const existing = await this.snapshotRepo.findOne({
      where: {
        userId,
        accountId: dto.accountId,
        snapshotDate: dto.date as any,
      },
    });

    let snapshot: AccountBalanceSnapshot;
    if (existing) {
      existing.balance = dto.balance;
      existing.notes = dto.notes ?? existing.notes;
      existing.isManualEntry = true;
      snapshot = await this.snapshotRepo.save(existing);
    } else {
      snapshot = await this.snapshotRepo.save(
        this.snapshotRepo.create({
          userId,
          accountId: dto.accountId,
          snapshotDate: dto.date as any,
          balance: dto.balance,
          isManualEntry: true,
          notes: dto.notes,
        }),
      );
    }

    const previousBalance = prevBefore ? Number(prevBefore.balance) : null;
    const difference = previousBalance !== null ? Number(dto.balance) - previousBalance : null;

    return {
      snapshot,
      previousBalance,
      difference,
    };
  }

  async bulkUpsert(userId: string, dto: BulkUpsertSnapshotDto) {
    const results = [];
    for (const snap of dto.snapshots) {
      const result = await this.upsertSnapshot(userId, snap);
      results.push(result);
    }
    return results;
  }

  async calculateFromTransactions(userId: string, year: number, month: number) {
    const accounts = await this.accountRepo.find({
      where: { userId, isActive: true },
    });

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    const daysInMonth = endDate.getDate();

    const results: Array<{ accountId: string; date: string; balance: number }> = [];

    for (const account of accounts) {
      // Get the account's current balance
      const currentBalance = Number(account.balance);

      // Get all transactions for this account after the month end to calculate backwards
      // We need to work backwards from current balance
      const transactionsAfterMonth = await this.transactionRepo
        .createQueryBuilder('t')
        .select('SUM(CASE WHEN t.type = :income THEN t.amount ELSE -t.amount END)', 'netAfter')
        .where('t.userId = :userId', { userId })
        .andWhere('t.accountId = :accountId', { accountId: account.id })
        .andWhere('t.date > :endDate', { endDate: endDate.toISOString().split('T')[0] })
        .setParameter('income', TransactionType.INCOME)
        .getRawOne();

      const netAfterMonth = Number(transactionsAfterMonth?.netAfter || 0);
      const balanceAtMonthEnd = currentBalance - netAfterMonth;

      // Now get daily transaction totals within the month
      const dailyTotals = await this.transactionRepo
        .createQueryBuilder('t')
        .select('DATE(t.date)', 'txDate')
        .addSelect(
          'SUM(CASE WHEN t.type = :income THEN t.amount ELSE -t.amount END)',
          'netAmount',
        )
        .where('t.userId = :userId', { userId })
        .andWhere('t.accountId = :accountId', { accountId: account.id })
        .andWhere('t.date >= :startDate', {
          startDate: startDate.toISOString().split('T')[0],
        })
        .andWhere('t.date <= :endDate', {
          endDate: endDate.toISOString().split('T')[0],
        })
        .setParameter('income', TransactionType.INCOME)
        .groupBy('DATE(t.date)')
        .getRawMany();

      const dailyMap: Record<string, number> = {};
      for (const row of dailyTotals) {
        const dateKey = typeof row.txDate === 'string'
          ? row.txDate
          : new Date(row.txDate).toISOString().split('T')[0];
        dailyMap[dateKey] = Number(row.netAmount);
      }

      // Build balances from end of month backwards
      let runningBalance = balanceAtMonthEnd;
      const dayBalances: Array<{ date: string; balance: number }> = [];

      for (let d = daysInMonth; d >= 1; d--) {
        const dateStr = new Date(year, month - 1, d).toISOString().split('T')[0];
        dayBalances.unshift({ date: dateStr, balance: runningBalance });
        // Subtract this day's net to get previous day's closing balance
        const dayNet = dailyMap[dateStr] || 0;
        runningBalance = runningBalance - dayNet;
      }

      // Save calculated snapshots (don't overwrite manual entries)
      for (const day of dayBalances) {
        const existing = await this.snapshotRepo.findOne({
          where: {
            userId,
            accountId: account.id,
            snapshotDate: day.date as any,
          },
        });

        if (!existing) {
          await this.snapshotRepo.save(
            this.snapshotRepo.create({
              userId,
              accountId: account.id,
              snapshotDate: day.date as any,
              balance: day.balance,
              isManualEntry: false,
            }),
          );
        }

        results.push({
          accountId: account.id,
          date: day.date,
          balance: existing ? Number(existing.balance) : day.balance,
        });
      }
    }

    return { calculated: results.length, results };
  }
}
