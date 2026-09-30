import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, IsNull, Not, Repository } from 'typeorm';
import {
  Account,
  AccountReconciliationStatus,
  AccountType,
  Transaction,
  TransactionSource,
  TransactionType,
} from '@database/entities';
import { AccountMatchingService } from '../accounts/account-matching.service';
import { TransactionsService } from '../transactions/transactions.service';
import {
  buildPrompt,
  JSON_TEMPLATE,
  ParsedStatement,
  parseStatementFile,
  StatementFormatError,
} from './statement-format';
import { AppTx, matchStatement, MATCH_WINDOW_DAYS } from './statement-matcher';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';

export interface SyncFailure {
  kind: 'create' | 'update' | 'delete';
  /** accountId for creates (they're applied per account), transactionId otherwise. */
  id: string;
  message: string;
}

@Injectable()
export class StatementSyncService {
  constructor(
    @InjectRepository(Account) private readonly accountRepository: Repository<Account>,
    @InjectRepository(Transaction) private readonly transactionRepository: Repository<Transaction>,
    private readonly accountMatchingService: AccountMatchingService,
    private readonly transactionsService: TransactionsService,
  ) {}

  async getKit(userId: string) {
    const accounts = await this.syncableAccounts(userId);
    return { prompt: buildPrompt(accounts), jsonTemplate: JSON_TEMPLATE };
  }

  async preview(
    userId: string,
    file: Express.Multer.File,
    accountOverrides: Record<string, string>,
  ) {
    let parsed: ParsedStatement[];
    try {
      parsed = parseStatementFile(file.buffer, file.originalname);
    } catch (error) {
      if (error instanceof StatementFormatError) throw new BadRequestException(error.message);
      throw error;
    }

    const accounts = await this.syncableAccounts(userId);
    const statements = await Promise.all(
      parsed.map((statement, index) =>
        this.previewStatement(userId, statement, accounts, accountOverrides[index]),
      ),
    );
    return {
      fileName: file.originalname,
      statements,
      // The accounts a statement may be (re)assigned to, so the picker matches the server's rules.
      accounts: accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
    };
  }

  async apply(userId: string, dto: ApplyStatementSyncDto) {
    const failures: SyncFailure[] = [];

    // Creates go in one DB transaction per account: a statement either lands whole or not at
    // all, so a failure never leaves an account half-synced.
    const createsByAccount = new Map<string, ApplyStatementSyncDto['creates']>();
    for (const c of dto.creates) {
      createsByAccount.set(c.accountId, [...(createsByAccount.get(c.accountId) ?? []), c]);
    }
    let created = 0;
    for (const [accountId, creates] of createsByAccount) {
      try {
        const rows = await this.transactionsService.createBatchFromIngestion(
          userId,
          creates.map((c) => ({
            accountId,
            date: toLocalDate(c.date),
            description: c.description,
            amount: c.amount,
            type: c.type,
            referenceNumber: c.referenceNumber ?? null,
            source: TransactionSource.IMPORT_FILE,
          })),
        );
        created += rows.length;
      } catch (error) {
        failures.push({ kind: 'create', id: accountId, message: messageOf(error) });
      }
    }

    // Updates and deletes go through the regular per-transaction paths (ownership check,
    // balance adjustment, audit log); each succeeds or fails on its own.
    let updated = 0;
    for (const u of dto.updates) {
      try {
        await this.transactionsService.update(u.transactionId, userId, {
          ...(u.date && { date: toLocalDate(u.date) }),
          ...(u.amount !== undefined && { amount: u.amount }),
          ...(u.type && { type: u.type as TransactionType }),
        });
        updated++;
      } catch (error) {
        failures.push({ kind: 'update', id: u.transactionId, message: messageOf(error) });
      }
    }

    let deleted = 0;
    for (const id of dto.deletes) {
      try {
        await this.transactionsService.remove(id, userId);
        deleted++;
      } catch (error) {
        failures.push({ kind: 'delete', id, message: messageOf(error) });
      }
    }

    // Update/delete failures aren't attributable to an account without another lookup, so any
    // failure at all withholds the "reconciled" mark — the user re-runs the sync to finish.
    if (dto.reconciledAccountIds.length && failures.length === 0) {
      await this.accountRepository.update(
        { id: In(dto.reconciledAccountIds), userId },
        {
          reconciliationStatus: AccountReconciliationStatus.RECONCILED,
          lastReconciledAt: new Date(),
        },
      );
    }

    return { created, updated, deleted, failures };
  }

  private syncableAccounts(userId: string) {
    return this.accountRepository.find({
      where: { userId, isActive: true, type: Not(AccountType.CASH) },
      order: { name: 'ASC' },
    });
  }

  private async previewStatement(
    userId: string,
    statement: ParsedStatement,
    accounts: Account[],
    overrideAccountId: string | undefined,
  ) {
    const { account, matchReason } = await this.resolveAccount(
      userId,
      statement,
      accounts,
      overrideAccountId,
    );

    const base = {
      source: statement.account,
      account: account && {
        id: account.id,
        name: account.name,
        type: account.type,
        currency: account.currency,
      },
      matchReason,
      errors: statement.errors,
    };

    if (!account || !statement.transactions.length) {
      return {
        ...base,
        lines: statement.transactions.map((tx) => ({ tx, match: null })),
        onlyInApp: [],
      };
    }

    const days = statement.transactions.map((tx) => tx.date).sort();
    const existing = await this.transactionRepository.find({
      where: {
        userId,
        accountId: account.id,
        mergedIntoId: IsNull(),
        date: Between(
          shiftDay(days[0], -MATCH_WINDOW_DAYS),
          shiftDay(days[days.length - 1], MATCH_WINDOW_DAYS),
        ) as unknown as Date,
      },
      select: ['id', 'date', 'description', 'amount', 'type', 'referenceNumber'],
      order: { date: 'ASC' },
    });

    const appTxs: AppTx[] = existing.map((t) => ({
      id: t.id,
      date: toIsoDay(t.date),
      description: t.description,
      amount: Number(t.amount),
      type: t.type,
      referenceNumber: t.referenceNumber,
    }));

    return { ...base, ...matchStatement(statement.transactions, appTxs) };
  }

  private async resolveAccount(
    userId: string,
    statement: ParsedStatement,
    accounts: Account[],
    overrideAccountId: string | undefined,
  ): Promise<{ account: Account | null; matchReason: string | null }> {
    if (overrideAccountId) {
      const account = accounts.find((a) => a.id === overrideAccountId);
      if (!account) throw new BadRequestException('Selected account not found');
      return { account, matchReason: 'Chosen by you' };
    }

    const { name, accountNumberLast4, bankName } = statement.account;
    const byName = name && accounts.find((a) => a.name.trim().toLowerCase() === name.toLowerCase());
    if (byName) return { account: byName, matchReason: 'Account name' };

    if (accountNumberLast4 || bankName) {
      const best = await this.accountMatchingService.findBestMatchingAccount(userId, {
        accountNumberLast4,
        bankName,
      });
      // The matcher also considers cash accounts; those can't be synced.
      if (best && accounts.some((a) => a.id === best.account.id)) {
        return { account: best.account, matchReason: best.matchReason };
      }
    }
    return { account: null, matchReason: null };
  }
}

function messageOf(error: unknown): string {
  const response = (error as { response?: { message?: unknown } })?.response?.message;
  if (typeof response === 'string') return response;
  if (Array.isArray(response)) return response.join(', ');
  return error instanceof Error ? error.message : 'Unknown error';
}

/** Local-midnight Date: TypeORM writes `date` columns from local getters, so this can't shift a day. */
function toLocalDate(isoDay: string): Date {
  const [y, m, d] = isoDay.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function toIsoDay(value: Date | string): string {
  if (typeof value === 'string') return value.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}

function shiftDay(isoDay: string, days: number): string {
  const d = new Date(`${isoDay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
