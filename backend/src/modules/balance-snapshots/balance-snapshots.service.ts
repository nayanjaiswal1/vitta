import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { AccountBalanceSnapshot } from '@database/entities/account-balance-snapshot.entity';
import { Account } from '@database/entities';
import { Transaction, TransactionType } from '@database/entities';
import { UpsertBalanceSnapshotDto, BulkUpsertSnapshotDto } from './dto/balance-snapshot.dto';

/** Net balance change for `:accountId` — incoming transfers add, everything else by its own sign. */
const NET_CHANGE_SQL =
  'SUM(CASE WHEN t.transferToAccountId = :accountId THEN t.amount WHEN t.type = :income THEN t.amount ELSE -t.amount END)';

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
      where: { userId },
      order: { name: 'ASC' },
    });

    // Snapshots have no userId; scope them through the user's accounts
    const snapshots = accounts.length
      ? await this.snapshotRepo.find({
          where: {
            accountId: In(accounts.map((a) => a.id)),
            snapshotDate: Between(new Date(startStr), new Date(endStr)),
          } as any,
          order: { snapshotDate: 'ASC' },
        })
      : [];

    // Build a map: accountId -> date -> snapshot
    const snapshotMap: Record<string, Record<string, AccountBalanceSnapshot>> = {};
    for (const snap of snapshots) {
      const dateKey =
        typeof snap.snapshotDate === 'string'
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
      throw new NotFoundException('Account not found');
    }

    // Find the most recent snapshot BEFORE the given date
    const prevBefore = await this.snapshotRepo
      .createQueryBuilder('s')
      .where('s.accountId = :accountId', { accountId: dto.accountId })
      .andWhere('s.snapshotDate < :date', { date: dto.date })
      .orderBy('s.snapshotDate', 'DESC')
      .getOne();

    // Upsert the snapshot
    const existing = await this.snapshotRepo.findOne({
      where: {
        accountId: dto.accountId,
        snapshotDate: new Date(dto.date),
      },
    });

    let snapshot: AccountBalanceSnapshot;
    if (existing) {
      existing.balance = dto.balance;
      existing.notes = dto.notes ?? existing.notes;
      existing.isManualEntry = true;
      snapshot = await this.snapshotRepo.save(existing);
    } else {
      snapshot = (await this.snapshotRepo.save(
        this.snapshotRepo.create({
          recordedByUserId: userId, // TODO: no userId on snapshot; using recordedByUserId
          accountId: dto.accountId,
          snapshotDate: new Date(dto.date),
          balance: dto.balance,
          isManualEntry: true,
          notes: dto.notes,
        } as any),
      )) as unknown as AccountBalanceSnapshot;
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
    const accounts = await this.accountRepo.find({ where: { userId } });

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
        .select(NET_CHANGE_SQL, 'netAfter')
        .where('t.userId = :userId', { userId })
        .andWhere('(t.accountId = :accountId OR t.transferToAccountId = :accountId)', {
          accountId: account.id,
        })
        .andWhere('t.date > :endDate', { endDate: endDate.toISOString().split('T')[0] })
        .setParameter('income', TransactionType.INCOME)
        .getRawOne();

      const netAfterMonth = Number(transactionsAfterMonth?.netAfter || 0);
      const balanceAtMonthEnd = currentBalance - netAfterMonth;

      // Now get daily transaction totals within the month
      const dailyTotals = await this.transactionRepo
        .createQueryBuilder('t')
        .select('DATE(t.date)', 'txDate')
        .addSelect(NET_CHANGE_SQL, 'netAmount')
        .where('t.userId = :userId', { userId })
        .andWhere('(t.accountId = :accountId OR t.transferToAccountId = :accountId)', {
          accountId: account.id,
        })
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
        const dateKey =
          typeof row.txDate === 'string'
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

      // Save calculated snapshots (don't overwrite manual entries): one read, one batched insert
      const existingRows = await this.snapshotRepo.find({
        where: {
          accountId: account.id,
          snapshotDate: Between(
            new Date(dayBalances[0].date),
            new Date(dayBalances[dayBalances.length - 1].date),
          ),
        } as any,
      });
      const existingByDate = new Map(
        existingRows.map((row) => [
          typeof row.snapshotDate === 'string'
            ? row.snapshotDate
            : new Date(row.snapshotDate).toISOString().split('T')[0],
          row,
        ]),
      );

      const missing = dayBalances.filter((day) => !existingByDate.has(day.date));
      if (missing.length) {
        await this.snapshotRepo.save(
          missing.map((day) =>
            this.snapshotRepo.create({
              recordedByUserId: userId, // TODO: no userId on snapshot
              accountId: account.id,
              snapshotDate: new Date(day.date),
              balance: day.balance,
              isManualEntry: false,
            } as any),
          ) as unknown as AccountBalanceSnapshot[],
        );
      }

      for (const day of dayBalances) {
        const existing = existingByDate.get(day.date);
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
