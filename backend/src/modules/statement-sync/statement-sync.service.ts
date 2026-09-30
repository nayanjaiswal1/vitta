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
import {
  AppTx,
  matchStatement,
  MATCH_WINDOW_DAYS,
  StatementMatch,
  TransferSuggestion,
} from './statement-matcher';
import { ApplyStatementSyncDto, SyncCreateDto } from './dto/apply-statement-sync.dto';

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
    await this.suggestTransfers(userId, statements, accounts);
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
      if (c.transferAccountId) continue; // applied below, one transfer at a time
      createsByAccount.set(c.accountId, [...(createsByAccount.get(c.accountId) ?? []), c]);
    }
    let created = 0;
    let updated = 0;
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

    // A statement line that is one side of a transfer (e.g. a card bill paid from the bank)
    // becomes ONE transfer row — or converts the other side's existing expense/income into it —
    // so the payment counts as neither spending nor income.
    for (const c of dto.creates.filter((x) => x.transferAccountId)) {
      try {
        if (await this.applyTransfer(userId, c)) updated++;
        else created++;
      } catch (error) {
        failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
      }
    }

    // Updates and deletes go through the regular per-transaction paths (ownership check,
    // balance adjustment, audit log); each succeeds or fails on its own.
    const rowsToUpdate = new Map(
      (dto.updates.length
        ? await this.transactionRepository.find({
            where: { userId, id: In(dto.updates.map((u) => u.transactionId)) },
            select: ['id', 'type', 'amount'],
          })
        : []
      ).map((t) => [t.id, t]),
    );
    for (const u of dto.updates) {
      try {
        await this.transactionsService.update(u.transactionId, userId, {
          ...(u.date && { date: toLocalDate(u.date) }),
          ...statementFieldsToRow(u, rowsToUpdate.get(u.transactionId)),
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
        lines: statement.transactions.map((tx): StatementMatch => ({ tx, match: null })),
        onlyInApp: [],
      };
    }

    const days = statement.transactions.map((tx) => tx.date).sort();
    const date = Between(
      shiftDay(days[0], -MATCH_WINDOW_DAYS),
      shiftDay(days[days.length - 1], MATCH_WINDOW_DAYS),
    ) as unknown as Date;
    // Transfers INTO this account are on its statement too (e.g. "payment received" on a card).
    const existing = await this.transactionRepository.find({
      where: [
        { userId, accountId: account.id, mergedIntoId: IsNull(), date },
        { userId, transferToAccountId: account.id, mergedIntoId: IsNull(), date },
      ],
      select: [
        'id',
        'date',
        'description',
        'amount',
        'type',
        'accountId',
        'transferToAccountId',
        'referenceNumber',
      ],
      order: { date: 'ASC' },
    });

    const appTxs = existing.map((t) => toAppTx(t, account.id));

    return { ...base, ...matchStatement(statement.transactions, appTxs) };
  }

  /**
   * Finds the other side of card payments and account-to-account moves among lines that match
   * nothing: first a line of another statement in this file (opposite direction, same amount,
   * within the match window), else an existing plain income/expense on another account.
   */
  private async suggestTransfers(
    userId: string,
    statements: { account: { id: string } | null; lines: StatementMatch[] }[],
    accounts: Account[],
  ) {
    const nameOf = new Map(accounts.map((a) => [a.id, a.name]));
    const open = statements.flatMap((st, statement) =>
      st.account
        ? st.lines
            .filter((line) => !line.match)
            .map((line) => ({ statement, line, side: { accountId: st.account!.id, ...line.tx } }))
        : [],
    );

    // Both sides are lines of this file.
    const paired = new Set<(typeof open)[number]>();
    for (const a of open) {
      if (paired.has(a) || a.line.tx.type !== 'expense') continue;
      const b = open.find((o) => !paired.has(o) && isOtherSide(a.side, o.side));
      if (!b) continue;
      paired.add(a).add(b);
      a.line.transfer = {
        accountId: b.side.accountId,
        accountName: nameOf.get(b.side.accountId) ?? '',
        pair: { statement: b.statement, row: b.line.tx.row },
      };
      b.line.transfer = {
        accountId: a.side.accountId,
        accountName: nameOf.get(a.side.accountId) ?? '',
        pair: { statement: a.statement, row: a.line.tx.row },
      };
    }

    // The other side is already in the app, recorded as a plain expense/income.
    const rest = open.filter((o) => !paired.has(o));
    if (!rest.length) return;
    const days = rest.map((o) => o.line.tx.date).sort();
    const candidates = await this.transactionRepository.find({
      where: {
        userId,
        mergedIntoId: IsNull(),
        type: In([TransactionType.INCOME, TransactionType.EXPENSE]),
        accountId: In(accounts.map((a) => a.id)),
        amount: In([...new Set(rest.map((o) => o.line.tx.amount))]),
        date: Between(
          shiftDay(days[0], -MATCH_WINDOW_DAYS),
          shiftDay(days[days.length - 1], MATCH_WINDOW_DAYS),
        ) as unknown as Date,
      },
      select: ['id', 'date', 'description', 'amount', 'type', 'accountId'],
    });
    const used = new Set<string>();
    for (const o of rest) {
      const c = candidates.find(
        (t) =>
          !used.has(t.id) &&
          isOtherSide(o.side, {
            accountId: t.accountId,
            date: toIsoDay(t.date),
            amount: Number(t.amount),
            type: t.type,
          }),
      );
      if (!c) continue;
      used.add(c.id);
      o.line.transfer = {
        accountId: c.accountId,
        accountName: nameOf.get(c.accountId) ?? '',
        existingTransactionId: c.id,
        existingDescription: c.description,
      } satisfies TransferSuggestion;
    }
  }

  /** Returns true when an existing row was converted, false when a new transfer was created. */
  private async applyTransfer(userId: string, c: SyncCreateDto): Promise<boolean> {
    const other = c.transferAccountId!;
    const [from, to] = c.type === 'expense' ? [c.accountId, other] : [other, c.accountId];
    const transfer = {
      type: TransactionType.TRANSFER,
      accountId: from,
      transferToAccountId: to,
      amount: c.amount,
    };

    if (c.existingTransactionId) {
      const existing = await this.transactionRepository.findOne({
        where: { id: c.existingTransactionId, userId, accountId: other },
        select: ['id'],
      });
      if (!existing) throw new BadRequestException('The matching transaction no longer exists');
      await this.transactionsService.update(existing.id, userId, transfer);
      return true;
    }

    await this.transactionsService.createBatchFromIngestion(userId, [
      {
        ...transfer,
        date: toLocalDate(c.date),
        description: c.description,
        referenceNumber: c.referenceNumber ?? null,
        source: TransactionSource.IMPORT_FILE,
      },
    ]);
    return false;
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

/** An app row as the given account's statement shows it (see AppTx). */
function toAppTx(t: Transaction, accountId: string): AppTx {
  const amount = Number(t.amount);
  const base = {
    id: t.id,
    date: toIsoDay(t.date),
    description: t.description,
    amount: Math.abs(amount),
    referenceNumber: t.referenceNumber,
  };
  if (t.type === TransactionType.TRANSFER) {
    const incoming = t.transferToAccountId === accountId;
    return {
      ...base,
      type: incoming ? 'income' : 'expense',
      kind: 'transfer',
      counterAccountId: (incoming ? t.accountId : t.transferToAccountId) ?? undefined,
    };
  }
  if (t.type === TransactionType.EXPENSE && amount < 0) {
    return { ...base, type: 'income', kind: 'refund' };
  }
  return { ...base, type: t.type === TransactionType.INCOME ? 'income' : 'expense' };
}

/**
 * Statement values (direction + positive amount) → the row's own fields. A transfer keeps its
 * type (its direction is fixed by its two accounts); a refund stays a negative expense unless
 * the statement says money went out.
 */
function statementFieldsToRow(
  u: { amount?: number; type?: 'income' | 'expense' },
  row: Pick<Transaction, 'type' | 'amount'> | undefined,
): { amount?: number; type?: TransactionType } {
  if (row?.type === TransactionType.TRANSFER) {
    return u.amount !== undefined ? { amount: u.amount } : {};
  }
  if (row?.type === TransactionType.EXPENSE && Number(row.amount) < 0) {
    if (u.amount === undefined && !u.type) return {};
    const abs = u.amount ?? Math.abs(Number(row.amount));
    return { amount: (u.type ?? 'income') === 'income' ? -abs : abs };
  }
  return {
    ...(u.amount !== undefined && { amount: u.amount }),
    ...(u.type && { type: u.type as TransactionType }),
  };
}

interface Side {
  accountId: string;
  date: string;
  amount: number;
  type: string;
}

/** Two movements that are the two ends of one transfer between accounts. */
function isOtherSide(a: Side, b: Side): boolean {
  return (
    a.accountId !== b.accountId &&
    a.type !== b.type &&
    Math.abs(a.amount - b.amount) < 0.005 &&
    Math.abs(Date.parse(a.date.slice(0, 10)) - Date.parse(b.date.slice(0, 10))) <=
      MATCH_WINDOW_DAYS * 86_400_000
  );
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
