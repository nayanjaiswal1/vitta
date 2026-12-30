import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, IsNull, Not, Repository } from 'typeorm';
import {
  Account,
  AccountReconciliationStatus,
  AccountType,
  ChangeRecord,
  LedgerGroupType,
  LedgerSplitType,
  Transaction,
  TransactionLineItem,
  TransactionSource,
  TransactionType,
  UserSetting,
} from '@database/entities';
import { AccountMatchingService } from '../accounts/account-matching.service';
import { TransactionsService } from '../transactions/transactions.service';
import { GroupsService } from '../groups/groups.service';
import { CategoryKind } from '../../database/entities/enums';
import { ensureCategoryPath, resolveCategoryPaths } from './category-tree';
import { balanceOn, setBalanceAsOf } from '../transactions/balance-effects';
import { MONEY_RULES_TEXT } from '../transactions/money-rules';
import { ChangeHistoryService } from '../change-history/change-history.service';
import { transactionSnapshot } from '../change-history/snapshot';
import {
  buildPrompt,
  isCardBillPayment,
  isCardPayment,
  isCardRefund,
  JSON_TEMPLATE,
  NewAccountType,
  ParsedStatement,
  parseStatementFile,
  StatementFormatError,
} from './statement-format';
import {
  AppTx,
  dayNumber,
  descriptionSimilarity,
  matchStatement,
  MATCH_WINDOW_DAYS,
  StatementMatch,
  TransferSuggestion,
} from './statement-matcher';
import { ApplyStatementSyncDto, SyncCreateDto } from './dto/apply-statement-sync.dto';

/** The `source` of statement-sync entries in the generic change history. */
export const CHANGE_SOURCE = 'statement_sync';

const NEW_ACCOUNT_TYPE: Record<NewAccountType, AccountType> = {
  bank: AccountType.BANK,
  card: AccountType.CARD,
  wallet: AccountType.WALLET,
  loan: AccountType.LOAN,
  investment: AccountType.INVESTMENT,
  other: AccountType.OTHER,
};

export interface SyncFailure {
  kind: 'account' | 'create' | 'update' | 'delete' | 'balance';
  /** New-account key, accountId for creates (applied per account), transactionId otherwise. */
  id: string;
  message: string;
}

@Injectable()
export class StatementSyncService {
  constructor(
    @InjectRepository(Account) private readonly accountRepository: Repository<Account>,
    @InjectRepository(Transaction) private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(UserSetting) private readonly userSettingRepository: Repository<UserSetting>,
    private readonly accountMatchingService: AccountMatchingService,
    private readonly transactionsService: TransactionsService,
    private readonly changeHistoryService: ChangeHistoryService,
    private readonly groupsService: GroupsService,
  ) {}

  private async markVerified(userId: string, ids: string[], label: string) {
    if (!ids.length) return;
    const stamp = { statementVerification: { at: new Date().toISOString(), label } };
    await this.transactionRepository
      .createQueryBuilder()
      .update(Transaction)
      .set({ metadata: () => `COALESCE(metadata, '{}'::jsonb) || :stamp::jsonb` })
      .where('id IN (:...ids) AND user_id = :userId', { ids, userId })
      .setParameter('stamp', JSON.stringify(stamp))
      .execute();
  }

  async getKit(userId: string) {
    return {
      // No account or category lists: the server matches (or creates) both from what the AI reports.
      // Known product names go in so the same item keeps one name across shops and receipts.
      prompt: buildPrompt(await this.transactionsService.knownProducts(userId)),
      jsonTemplate: JSON_TEMPLATE,
      // The "Edit transactions" prompt is built in the browser; it takes the rules from here.
      moneyRules: MONEY_RULES_TEXT,
    };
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

    // The AI names categories as paths; tie each to the user's category it matches. Paths with no
    // match are left for apply to create.
    const matched = await resolveCategoryPaths(
      this.transactionRepository.manager,
      userId,
      parsed.flatMap((s) => s.transactions.map((tx) => tx.category)),
    );
    for (const s of parsed) {
      for (const tx of s.transactions) {
        const id = tx.category && matched.get(tx.category);
        if (id) tx.categoryId = id;
      }
    }

    const accounts = await this.syncableAccounts(userId);
    const statements = await Promise.all(
      parsed.map((statement, index) =>
        this.previewStatement(userId, statement, accounts, accountOverrides[index]),
      ),
    );
    await this.suggestTransfers(userId, statements, accounts);
    await this.suggestMoves(userId, statements);
    return {
      fileName: file.originalname,
      statements,
      // The accounts a statement may be (re)assigned to, so the picker matches the server's rules.
      accounts: accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
    };
  }

  /** `onProgress` gets 0–99 as rows are done (it's run as a background job; see the processor). */
  async apply(
    userId: string,
    dto: ApplyStatementSyncDto,
    onProgress?: (percent: number) => unknown,
  ) {
    const failures: SyncFailure[] = [];
    const changes: ChangeRecord[] = [];
    const total =
      dto.creates.length + dto.updates.length + dto.deletes.length + (dto.balances?.length ?? 0);
    let done = 0;
    const tick = async (rows = 1) => {
      done += rows;
      await onProgress?.(Math.min(99, Math.floor((done * 100) / Math.max(total, 1))));
    };

    // Accounts the user chose to create from the file. A statement whose account can't be
    // created keeps its lines out, rather than landing them somewhere else.
    const newAccountIds = await this.createNewAccounts(userId, dto, changes, failures);
    const creates = await this.resolveCreateNames(
      userId,
      dto.creates.flatMap((c) => {
        const accountId = c.accountId ?? (c.newAccountKey && newAccountIds.get(c.newAccountKey));
        if (!accountId) return [];
        // A transfer to an account created in this same apply: now that it exists, use its id.
        const transferAccountId =
          c.transferAccountId ??
          (c.transferNewAccountKey ? newAccountIds.get(c.transferNewAccountKey) : undefined);
        if (c.transferNewAccountKey && !transferAccountId) {
          failures.push({
            kind: 'create',
            id: accountId,
            message: 'The account this transfer goes to could not be created',
          });
          return [];
        }
        return [{ ...c, accountId, transferAccountId }];
      }),
      failures,
    );

    // Creates go in one DB transaction per account: a statement either lands whole or not at
    // all, so a failure never leaves an account half-synced.
    const createsByAccount = new Map<string, typeof creates>();
    for (const c of creates) {
      // Applied below, one at a time.
      if (c.transferAccountId || c.moveTransactionId || c.personGroupId) continue;
      createsByAccount.set(c.accountId, [...(createsByAccount.get(c.accountId) ?? []), c]);
    }
    // On a credit card, money in that isn't the bill payment is a refund/cashback: a negative
    // expense, so it nets out of spending instead of counting as income.
    const typeOf = new Map(
      (
        await this.accountRepository.find({
          where: { userId, id: In([...createsByAccount.keys()]) },
          select: { id: true, type: true },
        })
      ).map((a) => [a.id, a.type]),
    );
    const asRefund = (c: (typeof creates)[number]) => isCardRefund(typeOf.get(c.accountId), c);

    let created = 0;
    let updated = 0;
    for (const [accountId, group] of createsByAccount) {
      try {
        const rows = await this.transactionsService.createBatchFromIngestion(
          userId,
          group.map((c) => ({
            accountId,
            date: toLocalDate(c.date),
            time: c.time ?? null,
            description: c.description,
            ...(asRefund(c)
              ? { amount: -c.amount, type: TransactionType.EXPENSE }
              : { amount: c.amount, type: c.type }),
            referenceNumber: c.referenceNumber ?? null,
            notes: c.notes,
            categoryId: c.categoryId,
            // Invoice items → categorised line items fitted to the amount (line-items.ts).
            lineItems: c.items,
            merchantName: c.merchant ?? null,
            location: c.location,
            source: TransactionSource.IMPORT_FILE,
          })),
        );
        created += rows.length;
        for (const row of rows)
          changes.push({ entity: 'transaction', id: row.id, action: 'create' });
      } catch (error) {
        failures.push({ kind: 'create', id: accountId, message: messageOf(error) });
      }
      await tick(group.length);
    }

    // A line whose twin sits on another account: move that row here rather than add a duplicate.
    for (const c of creates.filter(
      (x) => x.moveTransactionId && !x.transferAccountId && !x.personGroupId,
    )) {
      try {
        const row = await this.transactionRepository.findOne({
          where: { id: c.moveTransactionId, userId, accountId: Not(c.accountId) },
          select: {
            id: true,
            type: true,
            amount: true,
            date: true,
            accountId: true,
            transferToAccountId: true,
          },
        });
        if (!row) throw new BadRequestException('The transaction to move no longer exists');
        await this.transactionsService.update(row.id, userId, { accountId: c.accountId });
        changes.push({
          entity: 'transaction',
          id: row.id,
          action: 'update',
          before: transactionSnapshot(row),
        });
        updated++;
      } catch (error) {
        failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
      }
      await tick();
    }

    // A statement line that is one side of a transfer (e.g. a card bill paid from the bank)
    // becomes ONE transfer row — or converts the other side's existing expense/income into it —
    // so the payment counts as neither spending nor income.
    for (const c of creates.filter((x) => x.transferAccountId || x.personGroupId)) {
      try {
        const change = c.transferAccountId
          ? await this.applyTransfer(userId, c)
          : await this.applyPersonPayment(userId, c);
        changes.push(change);
        if (change.action === 'update') updated++;
        else created++;
      } catch (error) {
        failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
      }
      await tick();
    }

    // Updates and deletes go through the regular per-transaction paths (ownership check,
    // balance adjustment, audit log); each succeeds or fails on its own.
    const rowsToUpdate = new Map(
      (dto.updates.length
        ? await this.transactionRepository.find({
            where: { userId, id: In(dto.updates.map((u) => u.transactionId)) },
            select: {
              id: true,
              type: true,
              amount: true,
              date: true,
              accountId: true,
              transferToAccountId: true,
            },
          })
        : []
      ).map((t) => [t.id, t]),
    );
    const itemised = await this.itemisedIds(
      dto.updates.filter((u) => u.items?.length).map((u) => u.transactionId),
    );
    for (const u of dto.updates) {
      const row = rowsToUpdate.get(u.transactionId);
      try {
        if (!row) throw new BadRequestException('Transaction not found');
        const fields = statementFieldsToRow(u, row);
        const addItems = !!u.items?.length;
        // Never overwrite items the user already has; the statement only fills missing ones.
        if (addItems && itemised.has(row.id)) {
          throw new BadRequestException('This transaction already has line items');
        }
        await this.transactionsService.update(u.transactionId, userId, {
          ...(u.date && { date: toLocalDate(u.date) }),
          ...fields,
          ...(addItems && {
            lineItems: u.items,
            amount: fields.amount ?? Number(row.amount),
          }),
        });
        changes.push({
          entity: 'transaction',
          id: row.id,
          action: 'update',
          before: { ...transactionSnapshot(row), ...(addItems && { lineItems: [] }) },
        });
        updated++;
      } catch (error) {
        failures.push({ kind: 'update', id: u.transactionId, message: messageOf(error) });
      }
      await tick();
    }

    let deleted = 0;
    for (const id of new Set(dto.deletes)) {
      try {
        await this.transactionsService.remove(id, userId);
        changes.push({ entity: 'transaction', id, action: 'delete' });
        deleted++;
      } catch (error) {
        failures.push({ kind: 'delete', id, message: messageOf(error) });
      }
      await tick();
    }

    // The statement's balance on its date is the truth: the account's balance becomes that
    // plus whatever is recorded after that date. Last, so a revert restores it first.
    for (const b of dto.balances ?? []) {
      const accountId = b.accountId ?? (b.newAccountKey && newAccountIds.get(b.newAccountKey));
      if (!accountId) continue;
      try {
        const set = await setBalanceAsOf(
          this.accountRepository.manager,
          userId,
          accountId,
          b.date,
          b.amount,
        );
        if (set) {
          changes.push({
            entity: 'account',
            id: accountId,
            action: 'update',
            before: { balance: set.before },
          });
        }
      } catch (error) {
        failures.push({ kind: 'balance', id: accountId, message: messageOf(error) });
      }
      await tick();
    }

    // Update/delete failures aren't attributable to an account without another lookup, so any
    // failure at all withholds the "reconciled" mark — the user re-runs the sync to finish.
    if (dto.reconciledAccountIds.length && failures.length === 0) {
      const accounts = await this.accountRepository.find({
        where: { id: In(dto.reconciledAccountIds), userId },
        select: { id: true, reconciliationStatus: true, lastReconciledAt: true },
      });
      await this.accountRepository.update(
        { id: In(accounts.map((a) => a.id)), userId },
        {
          reconciliationStatus: AccountReconciliationStatus.RECONCILED,
          lastReconciledAt: new Date(),
        },
      );
      for (const a of accounts) {
        changes.push({
          entity: 'account',
          id: a.id,
          action: 'update',
          before: {
            reconciliationStatus: a.reconciliationStatus,
            lastReconciledAt: a.lastReconciledAt,
          },
        });
      }
    }

    // Everything now in line with the statement — matched, fixed or added from it — is marked
    // "verified by statement" (shown on the transaction's detail page).
    // ponytail: a revert doesn't clear the mark; track it in `before` if that ever matters.
    await this.markVerified(
      userId,
      [
        ...(dto.verifiedIds ?? []),
        ...changes.filter((c) => c.entity === 'transaction').map((c) => c.id),
      ].filter((id, i, all) => all.indexOf(id) === i && !dto.deletes.includes(id)),
      dto.label || 'Statement sync',
    );

    const changeSet = await this.changeHistoryService.record(
      userId,
      CHANGE_SOURCE,
      dto.label || 'Statement sync',
      changes,
      { created, updated, deleted, accountsCreated: newAccountIds.size },
    );

    return {
      created,
      updated,
      deleted,
      accountsCreated: newAccountIds.size,
      newAccountIds: Object.fromEntries(newAccountIds),
      failures,
      changeSetId: changeSet?.id ?? null,
    };
  }

  /** Creates the accounts a file introduced; returns key → new account id for those that worked. */
  private async createNewAccounts(
    userId: string,
    dto: ApplyStatementSyncDto,
    changes: ChangeRecord[],
    failures: SyncFailure[],
  ): Promise<Map<string, string>> {
    const ids = new Map<string, string>();
    const wanted = (dto.newAccounts ?? []).filter(
      (a, i, all) =>
        all.findIndex((b) => b.key === a.key) === i &&
        dto.creates.some((c) => !c.accountId && c.newAccountKey === a.key),
    );
    if (!wanted.length) return ids;

    // Names are unique per user, soft-deleted accounts included, so pick a free one.
    const existing = await this.accountRepository.find({
      where: { userId },
      withDeleted: true,
      select: { name: true, currency: true, isActive: true },
    });
    const taken = new Set(existing.map((a) => a.name.trim().toLowerCase()));
    // AI-detected currency first, then the user's profile currency, then their first account's.
    const settings = await this.userSettingRepository.findOne({
      where: { userId },
      select: { currency: true },
    });
    const defaultCurrency =
      settings?.currency || existing.find((a) => a.isActive)?.currency || 'USD';

    for (const a of wanted) {
      let name = a.name.trim();
      for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${a.name.trim()} (${n})`;
      taken.add(name.toLowerCase());
      try {
        const saved = await this.accountRepository.save(
          this.accountRepository.create({
            userId,
            name,
            type: NEW_ACCOUNT_TYPE[a.type],
            currency: a.currency ?? defaultCurrency,
            balance: a.openingBalance ?? 0,
            bankName: a.bankName ?? null,
            accountNumberLast4: a.accountNumberLast4 ?? null,
          }),
        );
        ids.set(a.key, saved.id);
        changes.push({ entity: 'account', id: saved.id, action: 'create' });
      } catch (error) {
        failures.push({ kind: 'account', id: a.key, message: messageOf(error) });
      }
    }
    return ids;
  }

  /** Which of these transactions already have line items. */
  private async itemisedIds(ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const rows = await this.transactionRepository.manager
      .getRepository(TransactionLineItem)
      .createQueryBuilder('li')
      .select('DISTINCT li.transaction_id', 'id')
      .where('li.transaction_id IN (:...ids)', { ids })
      .getRawMany<{ id: string }>();
    return new Set(rows.map((r) => r.id));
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
      // The statement's balance, and what the app shows for that same day (before applying).
      balance: statement.balance && {
        ...statement.balance,
        app: account
          ? await balanceOn(this.accountRepository.manager, account, statement.balance.date)
          : null,
      },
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
      select: {
        id: true,
        date: true,
        time: true,
        name: true,
        amount: true,
        type: true,
        accountId: true,
        transferToAccountId: true,
        referenceNumber: true,
        sourceKind: true,
        documentRequestId: true,
        metadata: true,
      },
      order: { date: 'ASC' },
    });

    const itemised = await this.itemisedIds(existing.map((t) => t.id));
    const appTxs = existing.map((t) => ({
      ...toAppTx(t, account.id),
      hasItems: itemised.has(t.id),
    }));

    return { ...base, ...matchStatement(statement.transactions, appTxs) };
  }

  /**
   * Finds the other side of card payments and account-to-account moves among lines that match
   * nothing: first a line of another statement in this file (opposite direction, same amount,
   * within the match window), else an existing plain income/expense on another account.
   */
  private async suggestTransfers(
    userId: string,
    statements: {
      account: { id: string } | null;
      source: { name?: string };
      lines: StatementMatch[];
    }[],
    accounts: Account[],
  ) {
    const nameOf = new Map(accounts.map((a) => [a.id, a.name]));
    // An account the file will create has no id yet: it is addressed by the same `new:<index>`
    // key apply uses, so a transfer between it and another statement of the file still pairs up.
    const idOf = (st: (typeof statements)[number], statement: number) =>
      st.account?.id ?? `new:${statement}`;
    statements.forEach((st, i) => {
      if (!st.account) nameOf.set(idOf(st, i), st.source.name ?? '');
    });
    const open = statements.flatMap((st, statement) =>
      st.lines
        .filter((line) => !line.match)
        .map((line) => ({ statement, line, side: { accountId: idOf(st, statement), ...line.tx } })),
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
      select: {
        id: true,
        date: true,
        name: true,
        metadata: true,
        amount: true,
        type: true,
        accountId: true,
      },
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

    // A card bill payment whose bank side isn't in the app yet: still a transfer, from the
    // bank that paid this card before (or the only bank account). The user can change it.
    const typeOf = new Map(accounts.map((a) => [a.id, a.type]));
    for (const o of rest) {
      if (
        o.line.transfer ||
        o.line.tx.type !== 'income' ||
        typeOf.get(o.side.accountId) !== AccountType.CARD ||
        !isCardPayment(o.line.tx.description)
      )
        continue;
      const payer = await this.cardPayer(userId, o.side.accountId, accounts);
      if (payer) o.line.transfer = { accountId: payer.id, accountName: payer.name };
    }
    // The bank side of a card bill ("CRED", "credit card bill") whose card statement isn't in
    // this file: a transfer to the card that bank last paid (or the only card), never spending.
    // Done before the own-account text match so "CRED" can't land on a CRED investment account.
    for (const o of rest) {
      if (
        o.line.transfer ||
        o.line.tx.type !== 'expense' ||
        typeOf.get(o.side.accountId) === AccountType.CARD ||
        !isCardBillPayment(o.line.tx.description)
      )
        continue;
      const card = await this.billCard(userId, o.side.accountId, accounts);
      if (card) o.line.transfer = { accountId: card.id, accountName: card.name };
      else o.line.billPayment = true; // card unknown: the user picks it, it stays out of own-account matching
    }
    // A statement uploaded alone has no other side to pair with, so the line would be saved as
    // plain spending/income. If its text names another of the user's own accounts, it's a transfer.
    // ponytail: name/bank/last-4 text match only, add UPI-handle/phone matching if it misses.
    for (const o of rest) {
      if (o.line.transfer || o.line.billPayment) continue;
      const text = o.line.tx.description.toLowerCase();
      const own = accounts.find(
        (a) => a.id !== o.side.accountId && ownAccountTerms(a).some((term) => text.includes(term)),
      );
      if (own) o.line.transfer = { accountId: own.id, accountName: own.name };
    }
    // Same rule as apply(), so the review shows what will be saved.
    for (const o of open) {
      o.line.refund = !o.line.transfer && isCardRefund(typeOf.get(o.side.accountId), o.line.tx);
    }
  }

  /**
   * Lines that match nothing here may already be in the app under another account (loaded into
   * the wrong one): same amount and direction within the match window. Rows another line of this
   * file matched are left alone.
   */
  private async suggestMoves(
    userId: string,
    statements: { account: { id: string } | null; lines: StatementMatch[] }[],
  ) {
    const open = statements.flatMap((st) =>
      st.account
        ? st.lines
            .filter((line) => !line.match && !line.transfer)
            .map((line) => ({ line, accountId: st.account!.id }))
        : [],
    );
    if (!open.length) return;
    const claimed = new Set(
      statements.flatMap((st) => st.lines.flatMap((l) => (l.match ? [l.match.id] : []))),
    );
    const days = open.map((o) => o.line.tx.date).sort();
    const amounts = [...new Set(open.map((o) => o.line.tx.amount))];
    const candidates = await this.transactionRepository.find({
      where: {
        userId,
        mergedIntoId: IsNull(),
        type: In([TransactionType.INCOME, TransactionType.EXPENSE]),
        amount: In([...amounts, ...amounts.map((a) => -a)]),
        date: Between(
          shiftDay(days[0], -MATCH_WINDOW_DAYS),
          shiftDay(days[days.length - 1], MATCH_WINDOW_DAYS),
        ) as unknown as Date,
      },
      select: {
        id: true,
        date: true,
        name: true,
        metadata: true,
        amount: true,
        type: true,
        accountId: true,
      },
    });
    if (!candidates.length) return;
    const names = new Map(
      (
        await this.accountRepository.find({
          where: { userId, id: In([...new Set(candidates.map((t) => t.accountId))]) },
          select: { id: true, name: true },
        })
      ).map((a) => [a.id, a.name]),
    );
    const used = new Set<string>();
    for (const { line, accountId } of open) {
      const best = candidates
        .filter((t) => {
          const a = toAppTx(t, t.accountId);
          return (
            t.accountId !== accountId &&
            !claimed.has(t.id) &&
            !used.has(t.id) &&
            a.type === line.tx.type &&
            a.amount === line.tx.amount &&
            // same amount alone is a coincidence ("Anand dairy" vs "Amazon"); need a shared word
            descriptionSimilarity(line.tx.description, t.description) > 0
          );
        })
        .map((t) => ({
          t,
          gap: Math.abs(dayNumber(toIsoDay(t.date)) - dayNumber(line.tx.date)),
        }))
        .filter((x) => x.gap <= MATCH_WINDOW_DAYS)
        .sort((x, y) => x.gap - y.gap)[0]?.t;
      if (!best) continue;
      used.add(best.id);
      line.elsewhere = {
        transactionId: best.id,
        accountId: best.accountId,
        accountName: names.get(best.accountId) ?? '',
        description: best.description,
        date: toIsoDay(best.date),
      };
    }
  }

  /** The account that usually pays this card: its last transfer source, else the only bank. */
  private async cardPayer(userId: string, cardId: string, accounts: Account[]) {
    const last = await this.transactionRepository.findOne({
      where: { userId, type: TransactionType.TRANSFER, transferToAccountId: cardId },
      order: { date: 'DESC' },
      select: { id: true, accountId: true },
    });
    const banks = accounts.filter((a) => a.type === AccountType.BANK);
    return accounts.find((a) => a.id === last?.accountId) ?? (banks.length === 1 ? banks[0] : null);
  }

  /** The card this bank usually pays: its last transfer to a card, else the only card. */
  private async billCard(userId: string, bankId: string, accounts: Account[]) {
    const cards = accounts.filter((a) => a.type === AccountType.CARD);
    // A bank created from this same file ("new:<n>") has no history yet, and isn't a uuid.
    const last = bankId.startsWith('new:')
      ? null
      : await this.transactionRepository.findOne({
          where: { userId, type: TransactionType.TRANSFER, accountId: bankId },
          order: { date: 'DESC' },
          select: { id: true, transferToAccountId: true },
        });
    return (
      cards.find((a) => a.id === last?.transferToAccountId) ??
      (cards.length === 1 ? cards[0] : null)
    );
  }

  /** Saves one transfer line; returns what it did, for the change history. */
  private async applyTransfer(
    userId: string,
    c: SyncCreateDto & { accountId: string },
  ): Promise<ChangeRecord> {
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
        select: {
          id: true,
          type: true,
          amount: true,
          date: true,
          accountId: true,
          transferToAccountId: true,
        },
      });
      if (!existing) throw new BadRequestException('The matching transaction no longer exists');
      await this.transactionsService.update(existing.id, userId, transfer);
      return {
        entity: 'transaction',
        id: existing.id,
        action: 'update',
        before: transactionSnapshot(existing),
      };
    }

    const [row] = await this.transactionsService.createBatchFromIngestion(userId, [
      {
        ...transfer,
        date: toLocalDate(c.date),
        time: c.time ?? null,
        description: c.description,
        referenceNumber: c.referenceNumber ?? null,
        notes: c.notes,
        source: TransactionSource.IMPORT_FILE,
      },
    ]);
    return { entity: 'transaction', id: row.id, action: 'create' };
  }

  /**
   * Saves a line paid to / received from a person as a settlement in their one-to-one ledger
   * (positive = I paid them). The row and its ledger entry land together or not at all.
   */
  private async applyPersonPayment(
    userId: string,
    c: SyncCreateDto & { accountId: string },
  ): Promise<ChangeRecord> {
    const group = await this.groupsService.findOne(c.personGroupId!, userId);
    const other = group?.members.find((m) => m.userId !== userId);
    if (!group || group.type !== LedgerGroupType.ONE_TO_ONE || !other) {
      throw new BadRequestException('Pick a person you have a one-to-one ledger with');
    }
    const [row] = await this.transactionsService.createBatchFromIngestion(userId, [
      {
        accountId: c.accountId,
        type: TransactionType.SETTLEMENT,
        amount: c.type === 'expense' ? c.amount : -c.amount,
        date: toLocalDate(c.date),
        time: c.time ?? null,
        description: c.description,
        referenceNumber: c.referenceNumber ?? null,
        notes: c.notes,
        source: TransactionSource.IMPORT_FILE,
      },
    ]);
    if (!row) throw new BadRequestException('This date is locked');
    try {
      await this.groupsService.splitTransaction(userId, row.id, {
        groupId: group.id,
        withMemberId: other.id,
        splitType: LedgerSplitType.EXACT,
      });
    } catch (error) {
      await this.transactionsService.remove(row.id, userId);
      throw error;
    }
    return { entity: 'transaction', id: row.id, action: 'create' };
  }

  /**
   * Turns the names the AI gave into rows: a category path becomes the user's category (created
   * if missing), a person becomes their one-to-one ledger (created if missing). A line whose
   * person can't be created fails on its own; a category that can't be created is just left off.
   */
  private async resolveCreateNames<T extends SyncCreateDto & { accountId: string }>(
    userId: string,
    creates: T[],
    failures: { push(f: { kind: 'create'; id: string; message: string }): unknown },
  ): Promise<T[]> {
    const manager = this.transactionRepository.manager;
    const categories = new Map<string, string | undefined>();
    const ledgers = new Map<string, string>();
    const out: T[] = [];
    for (const c of creates) {
      if (c.personName && !c.personGroupId && !c.transferAccountId) {
        try {
          const key = c.personName.trim().toLowerCase();
          if (!ledgers.has(key)) ledgers.set(key, await this.personLedger(userId, c.personName));
          c.personGroupId = ledgers.get(key);
        } catch (error) {
          failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
          continue;
        }
      }
      if (c.categoryName && !c.categoryId && !c.personGroupId && !c.transferAccountId) {
        const key = `${c.type}|${c.categoryName}`;
        if (!categories.has(key)) {
          categories.set(
            key,
            await ensureCategoryPath(
              manager,
              userId,
              c.categoryName,
              c.type === 'income' ? CategoryKind.INCOME : CategoryKind.EXPENSE,
            ).catch(() => undefined),
          );
        }
        c.categoryId = categories.get(key);
      }
      out.push(c);
    }
    return out;
  }

  /** The user's one-to-one ledger with this person, created when there isn't one yet. */
  private async personLedger(userId: string, name: string): Promise<string> {
    const wanted = name.trim().toLowerCase();
    const groups = await this.groupsService.findAll(userId);
    const hit = groups.find(
      (g) =>
        g.type === LedgerGroupType.ONE_TO_ONE &&
        !g.splitwiseId &&
        g.name.trim().toLowerCase() === wanted,
    );
    if (hit) return hit.id;
    const created = await this.groupsService.create(userId, {
      name: name.trim(),
      type: LedgerGroupType.ONE_TO_ONE,
    } as Parameters<GroupsService['create']>[1]);
    return created.id;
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

    const { name, accountNumberLast4, bankName, type } = statement.account;
    const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '');
    const byName = name && accounts.find((a) => plain(a.name) === plain(name));
    if (byName) return { account: byName, matchReason: 'Account name' };

    // A wallet (UPI Lite) shows its linked bank's number and bank name — matching on those
    // would land it on the bank account, so an unknown wallet is offered as a new account.
    if (type !== 'wallet' && (accountNumberLast4 || bankName)) {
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
/**
 * Vouched for by something other than this statement: an invoice/receipt, or an earlier statement
 * sync. A row from a plain file import is not: one loaded into the wrong account has to show up
 * as "only in app" when that account's statement doesn't list it.
 */
function isFromStatement(t: Transaction): boolean {
  return (
    !!t.metadata?.statementVerification ||
    !!t.documentRequestId ||
    t.sourceKind === TransactionSource.IMPORT_DOCUMENT
  );
}

function toAppTx(t: Transaction, accountId: string): AppTx {
  const amount = Number(t.amount);
  const base = {
    id: t.id,
    date: toIsoDay(t.date),
    time: t.time,
    description: t.description,
    amount: Math.abs(amount),
    referenceNumber: t.referenceNumber,
    fromStatement: isFromStatement(t),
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
  // A settlement's sign is its direction: negative = money received from the person.
  const incoming =
    t.type === TransactionType.INCOME || (t.type === TransactionType.SETTLEMENT && amount < 0);
  return { ...base, type: incoming ? 'income' : 'expense' };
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
  // A refund (negative expense) or a settlement keeps its type; the statement's direction is the sign.
  if (
    (row?.type === TransactionType.EXPENSE && Number(row.amount) < 0) ||
    row?.type === TransactionType.SETTLEMENT
  ) {
    if (u.amount === undefined && !u.type) return {};
    const abs = u.amount ?? Math.abs(Number(row.amount));
    const incoming = u.type ? u.type === 'income' : Number(row.amount) < 0;
    return { amount: incoming ? -abs : abs };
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
/** Lower-cased words a statement line uses to name this account (its name, bank names). */
function ownAccountTerms(a: Account): string[] {
  return [a.name, a.bankName, ...(a.alternateBankNames ?? [])]
    .map((t) => t?.trim().toLowerCase() ?? '')
    .filter((t) => t.length >= 4);
}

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
