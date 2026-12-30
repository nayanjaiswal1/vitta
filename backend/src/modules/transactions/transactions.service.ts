import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { Repository, In, IsNull, DataSource, EntityManager } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { format } from 'date-fns';
import {
  Transaction,
  Account,
  Category,
  TransactionLineItem,
  TransactionSource,
  TransactionType,
  AuditLog,
  Tag,
  TransactionTag,
  ChangeRecord,
  ChangeSet,
} from '@database/entities';
import { TRANSACTION_CONSTANTS } from '../../shared/constants/auth.constants';
import { AccountsService } from '../accounts/accounts.service';
import { AuditService } from '../audit/audit.service';
import { AuditAction } from '@database/entities';
import { statementMeta } from '@database/entities/transaction.entity';
import { TransactionPatternService } from './transaction-pattern.service';
import {
  TRANSACTION_JOBS_QUEUE,
  PatternLearningJob,
  AuditLogJob,
} from './transaction-jobs.processor';
import {
  CreateTransactionDto,
  UpdateTransactionDto,
  TransactionFilters,
  TransactionScope,
  TransactionStatus,
} from './dto/transaction.dto';
import { StorageService } from '@common/storage/storage.service';
import { DocumentProcessingResponse } from '@database/entities/document-processing-response.entity';
import { RecordTransactionSettlementDto } from './dto/record-transaction-settlement.dto';
import { TransactionCollaborationService } from './transaction-collaboration.service';
import { amountError, applyBalanceEffects } from './balance-effects';
import { assertDatesEditable, lockError, loadDateWindow } from './date-window';
import { buildLineItems, lineItemDetails, type LineItemDraft } from './line-items';
import { transactionSnapshot } from '../change-history/snapshot';

/** The change-history `source` of AI bulk edits (UI and MCP). */
export const BULK_EDIT_CHANGE_SOURCE = 'ai_bulk_edit';

/** The change-history `source` of trading settlements (settleTrades). */
export const TRADING_CHANGE_SOURCE = 'trading';

export interface CanonicalTransactionCreateInput {
  type: string;
  amount: number;
  description: string;
  date: Date;
  /** "HH:MM" or "HH:MM:SS", when the source has it. */
  time?: string | null;
  accountId: string;
  categoryId?: string | null;
  currency?: string;
  notes?: string;
  location?: string;
  tagIds?: string[];
  metadata?: Record<string, any>;
  status?: TransactionStatus;
  scope?: TransactionScope;
  reviewRequired?: boolean;
  reviewNotes?: string | null;
  /**
   * Invoice items, in any extractor's shape (see line-items.ts). A category may be given by name
   * (`category`). When `amount` is also set, the items are fitted to it (tax/discount).
   */
  lineItems?: (Omit<LineItemDraft, 'description'> & { description?: string })[];
  sourceType?: TransactionSource;
  sourceId?: string | null;
  source?: TransactionSource;
  statementId?: string | null;
  referenceNumber?: string | null;
  transferToAccountId?: string | null;
  /** For a refund/cashback (negative expense): the purchase it came back from. */
  refundOfTransactionId?: string | null;
  isSelfTransfer?: boolean;
  linkedTransactionId?: string | null;
  lendBorrowId?: string | null;
  groupTransactionId?: string | null;
  idempotencyKey?: string;
  merchantName?: string | null;
  name?: string | null;
}

@Injectable()
export class TransactionsService {
  private readonly logger = new Logger(TransactionsService.name);

  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(TransactionLineItem)
    private lineItemRepository: Repository<TransactionLineItem>,
    @InjectRepository(DocumentProcessingResponse)
    private documentProcessingResponseRepository: Repository<DocumentProcessingResponse>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
    @InjectRepository(ChangeSet)
    private changeSetRepository: Repository<ChangeSet>,
    private accountsService: AccountsService,
    private auditService: AuditService,
    private dataSource: DataSource,
    private storageService: StorageService,
    private collaborationService: TransactionCollaborationService,
    @Inject(forwardRef(() => TransactionPatternService))
    private patternService: TransactionPatternService,
    @InjectQueue(TRANSACTION_JOBS_QUEUE)
    private transactionJobsQueue: Queue,
  ) {}

  async create(
    userId: string,
    createDto: CreateTransactionDto | CanonicalTransactionCreateInput,
  ): Promise<Transaction> {
    if (createDto.idempotencyKey) {
      // Metadata is jsonb and typically carries other keys (scope, status, contextSnapshot, ...),
      // so this must be a containment match (`@>`), not an equality match on the whole column —
      // an equality match would only ever hit a row whose metadata is *exactly*
      // `{"idempotencyKey": "..."}`, which never happens in practice.
      const existing = await this.transactionRepository
        .createQueryBuilder('transaction')
        .where('transaction.userId = :userId', { userId })
        .andWhere('transaction.metadata @> :idempotencyFilter::jsonb', {
          idempotencyFilter: JSON.stringify({ idempotencyKey: createDto.idempotencyKey }),
        })
        .getOne();
      if (existing) {
        return this.serializeTransactionView(existing) as unknown as Transaction;
      }
    }

    const createdIds = await this.dataSource.transaction(async (manager) => {
      const saved = await this.createCanonicalInManager(manager, userId, {
        ...createDto,
        source: TransactionSource.MANUAL,
        // Routed through contextSnapshot (not metadata directly) because buildMetadataPatch
        // only reads dto.contextSnapshot when assembling the transaction's metadata column.
        contextSnapshot: {
          ...((createDto as any).contextSnapshot || {}),
          ...(createDto.idempotencyKey && { idempotencyKey: createDto.idempotencyKey }),
        },
      } as CanonicalTransactionCreateInput & { contextSnapshot: Record<string, unknown> });
      return [saved.id];
    });

    const [created] = await this.loadTransactionsForSideEffects(userId, createdIds);
    await this.runPostCreateSideEffects(userId, [created]);
    return this.serializeTransactionView(created) as unknown as Transaction;
  }

  async createCanonicalInManager(
    manager: EntityManager,
    userId: string,
    input: CanonicalTransactionCreateInput,
    accountCache?: Map<string, Account>,
  ): Promise<Transaction> {
    const accountRepository = manager.getRepository(Account);
    const tagRepository = manager.getRepository(Tag);

    if (!Object.values(TransactionType).includes(input.type as TransactionType)) {
      throw new BadRequestException(`Invalid transaction type: ${input.type}`);
    }

    if (!input.accountId) {
      throw new BadRequestException('accountId is required');
    }
    if (!input.description) {
      throw new BadRequestException('description is required');
    }
    if (!input.date) {
      throw new BadRequestException('date is required');
    }
    if (!input.lineItems?.length && (input.amount === undefined || input.amount === null)) {
      throw new BadRequestException('amount is required');
    }
    await assertDatesEditable(manager, userId, input.date);

    let account = accountCache?.get(input.accountId);

    if (!account) {
      account = await accountRepository.findOne({
        where: { id: input.accountId, userId },
      });
      if (accountCache && account) {
        accountCache.set(input.accountId, account);
      }
    }

    if (!account) {
      throw new BadRequestException('Account not found or access denied');
    }
    if (!account.isActive) {
      throw new BadRequestException(
        `Account "${account.name}" is archived and cannot receive new transactions. Restore it first.`,
      );
    }

    // Items from every source go through the one line-item pipeline: categories by name,
    // fitted to the charged amount. The UI sends no amount with items, so theirs is the sum.
    const lineItems = input.lineItems?.length
      ? await buildLineItems(
          manager,
          userId,
          input.lineItems,
          input.amount ?? input.lineItems.reduce((sum, item) => sum + Number(item.amount), 0),
        )
      : [];

    if (input.type === TransactionType.TRANSFER && lineItems.length) {
      throw new BadRequestException('Transfer transactions cannot have line items');
    }

    await this.assertCategoriesExist(manager, userId, [
      input.categoryId,
      ...lineItems.map((item) => item.categoryId),
    ]);

    const totalAmount = lineItems.length
      ? lineItems.reduce((sum: number, item) => sum + Number(item.amount), 0)
      : input.amount;
    const invalidAmount = amountError(input.type as TransactionType, Number(totalAmount));
    if (invalidAmount) throw new BadRequestException(invalidAmount);

    const transferToAccountId = await this.resolveTransferTarget(
      manager,
      userId,
      input.type,
      account,
      input.transferToAccountId,
    );
    const refundOf = await this.resolveRefundOf(
      manager,
      userId,
      input.type,
      Number(totalAmount),
      input.refundOfTransactionId,
    );

    const transaction = manager.create(Transaction, {
      // Empty until TransactionMerchantSubscriber names it (merchant, else the bank's text).
      name: input.name || '',
      amount: totalAmount,
      type: input.type as Transaction['type'],
      date: input.date,
      time: input.time ?? null,
      accountId: input.accountId,
      currency: input.currency || account.currency || 'USD',
      categoryId: input.categoryId || null,
      notes: input.notes,
      location: input.location,
      userId,
      createdByUserId: userId,
      sourceKind: input.source || TransactionSource.MANUAL,
      sourceRef: input.sourceId || input.statementId || null,
      referenceNumber: input.referenceNumber || null,
      transferToAccountId,
      merchantName: input.merchantName ?? null,
      metadata: statementMeta(input.description, {
        ...this.buildMetadataPatch(
          input as Partial<CreateTransactionDto & UpdateTransactionDto>,
          undefined,
          totalAmount,
          userId,
          input.type,
          input.currency || account.currency,
        ),
        ...(refundOf && { refundOf }),
      }),
    });

    const saved = await manager.save(transaction);

    if (input.tagIds?.length) {
      const tags = await tagRepository.find({
        where: [
          { id: In(input.tagIds), userId },
          { id: In(input.tagIds), userId: IsNull() },
        ],
      });

      if (tags.length > 0) {
        const tagTagRepository = manager.getRepository(TransactionTag);
        await tagTagRepository.save(
          tags.map((tag) => tagTagRepository.create({ transactionId: saved.id, tagId: tag.id })),
        );
      }
    }

    if (lineItems.length) {
      const lineItemRows = lineItems.map((item, index: number) =>
        manager.create(TransactionLineItem, {
          transactionId: saved.id,
          categoryId: item.categoryId,
          description: item.description,
          amount: item.amount,
          ...lineItemDetails(item),
          sortOrder: index,
        }),
      );
      await manager.save(lineItemRows);
    }

    await applyBalanceEffects(manager, saved, 1);

    return saved;
  }

  async createBatchFromIngestion(
    userId: string,
    inputs: CanonicalTransactionCreateInput[],
  ): Promise<Transaction[]> {
    const createdIds = await this.dataSource.transaction(async (manager) => {
      const accountCache = new Map<string, Account>();
      const savedTransactions: Transaction[] = [];

      for (const input of await this.unlockedOnly(manager, userId, inputs)) {
        const saved = await this.createCanonicalInManager(manager, userId, input, accountCache);
        savedTransactions.push(saved);
      }

      return savedTransactions.map((transaction) => transaction.id);
    });

    const created = await this.loadTransactionsForSideEffects(userId, createdIds);
    await this.runPostCreateSideEffects(userId, created);
    return Promise.all(
      created.map((transaction) => this.serializeTransactionView(transaction)),
    ) as unknown as Transaction[];
  }

  /** Imports skip rows inside the locked range instead of failing the whole batch. */
  async unlockedOnly<T extends { date: Date | string }>(
    manager: EntityManager,
    userId: string,
    inputs: T[],
  ): Promise<T[]> {
    const window = await loadDateWindow(manager, userId);
    return inputs.filter((input) => !lockError(window, input.date));
  }

  async removeStatementTransactions(userId: string, importLogId: string): Promise<number> {
    const removedTransactions = await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);

      const transactions = await transactionRepo.find({
        where: { userId, sourceRef: importLogId },
      });

      for (const transaction of transactions) {
        await applyBalanceEffects(manager, transaction, -1);
        // soft delete via deletedAt (TypeORM soft-delete)
        transaction.updatedByUserId = userId;
      }

      if (transactions.length > 0) {
        await transactionRepo.save(transactions);
      }

      return transactions.map((transaction) => ({
        id: transaction.id,
        description: transaction.description,
      }));
    });

    await Promise.all(
      removedTransactions.map((transaction) =>
        this.auditService.logTransactionChange(
          userId,
          AuditAction.DELETE,
          transaction.id,
          null,
          null,
          `Deleted statement-linked transaction: ${transaction.description || 'Untitled'}`,
        ),
      ),
    );

    return removedTransactions.length;
  }

  async findAll(userId: string, filters?: TransactionFilters) {
    const { MAX_LIMIT, DEFAULT_LIMIT } = TRANSACTION_CONSTANTS;

    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.account', 'account')
      .leftJoinAndSelect('transaction.category', 'category')
      .leftJoinAndSelect('transaction.tagLinks', 'tagLinks')
      .leftJoinAndSelect('tagLinks.tag', 'tagLinkTag')
      .leftJoinAndSelect('transaction.lineItems', 'lineItems')
      .leftJoinAndSelect('lineItems.category', 'lineItemCategory')
      .leftJoinAndSelect('transaction.ledgerEntry', 'ledgerEntry')
      .leftJoinAndSelect('ledgerEntry.paidByMember', 'paidByMember')
      .leftJoinAndSelect('paidByMember.user', 'paidByUser')
      .leftJoinAndSelect('ledgerEntry.splits', 'ledgerSplits')
      .leftJoinAndSelect('ledgerSplits.member', 'splitMember')
      .leftJoinAndSelect('splitMember.user', 'splitMemberUser')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.deletedAt IS NULL');

    for (const key of ['startDate', 'endDate'] as const) {
      if (filters?.[key] && isNaN(Date.parse(filters[key]))) {
        throw new BadRequestException(`${key} must be a valid date`);
      }
    }
    if (filters?.startDate) {
      queryBuilder.andWhere('transaction.date >= :startDate', {
        startDate: new Date(filters.startDate),
      });
    }
    if (filters?.endDate) {
      queryBuilder.andWhere('transaction.date <= :endDate', { endDate: new Date(filters.endDate) });
    }

    if (filters?.tagId) {
      queryBuilder.andWhere(
        'EXISTS (SELECT 1 FROM transaction_tags tt WHERE tt.transaction_id = transaction.id AND tt.tag_id IN (:...tagIds))',
        { tagIds: filters.tagId.split(',').filter(Boolean) },
      );
    }

    if (filters?.type) {
      // Comma-separated for several types.
      queryBuilder.andWhere('transaction.type IN (:...types)', {
        types: String(filters.type).split(',').filter(Boolean),
      });
    }

    if (filters?.categoryId) {
      queryBuilder.andWhere('transaction.categoryId IN (:...categoryIds)', {
        categoryIds: filters.categoryId.split(',').filter(Boolean),
      });
    }

    if (filters?.accountId) {
      // Incoming transfers belong to the destination account's history too.
      queryBuilder.andWhere(
        '(transaction.accountId = :accountId OR transaction.transferToAccountId = :accountId)',
        { accountId: filters.accountId },
      );
    }

    if (filters?.accountIds) {
      queryBuilder.andWhere('transaction.accountId IN (:...accountIds)', {
        accountIds: filters.accountIds.split(',').filter(Boolean),
      });
    }

    if (filters?.uncategorized === 'true' || filters?.uncategorized === true) {
      queryBuilder
        .andWhere('transaction.categoryId IS NULL')
        .andWhere('transaction.type != :transferType', { transferType: TransactionType.TRANSFER })
        .andWhere('lineItems.id IS NULL');
    }

    if (filters?.statementId) {
      queryBuilder.andWhere('transaction.sourceRef = :statementId', {
        statementId: filters.statementId,
      });
    }

    if (filters?.source) {
      queryBuilder.andWhere('transaction.source = :source', { source: filters.source });
    }

    if (filters?.hideSelfTransfers === 'true' || filters?.hideSelfTransfers === true) {
      queryBuilder.andWhere('transaction.type != :transferType', {
        transferType: TransactionType.TRANSFER,
      });
    }

    // Amount filters go by size, so a refund (negative) matches like its purchase would.
    // hideBelow is the saved "hide small" preference; minAmount/maxAmount the Filters range.
    const minAmount = Math.max(Number(filters?.hideBelow) || 0, Number(filters?.minAmount) || 0);
    if (minAmount > 0) {
      queryBuilder.andWhere('ABS(transaction.amount) >= :minAmount', { minAmount });
    }
    const maxAmount = Number(filters?.maxAmount);
    if (maxAmount > 0) {
      queryBuilder.andWhere('ABS(transaction.amount) <= :maxAmount', { maxAmount });
    }

    const search = filters?.search?.trim();
    if (search) {
      // Tags/line items via EXISTS so the joined rows used for display aren't filtered too.
      const textMatch = [
        'transaction.name',
        "transaction.metadata->>'statementText'",
        'transaction.notes',
        'transaction.merchantName',
        'transaction.referenceNumber',
        'transaction.location',
        'category.name',
        'account.name',
        'transferToAccount.name',
      ].map((col) => `${col} ILIKE :search`);
      textMatch.push(
        'EXISTS (SELECT 1 FROM transaction_tags tt JOIN tags tg ON tg.id = tt.tag_id WHERE tt.transaction_id = transaction.id AND tg.name ILIKE :search)',
        'EXISTS (SELECT 1 FROM transaction_line_items li WHERE li.transaction_id = transaction.id AND li.description ILIKE :search)',
      );
      // "₹1,250.5" / "-1250" should find 1250.50: match the bare digits against the amount.
      const amountDigits = search.replace(/[^\d.]/g, '');
      if (/\d/.test(search) && /^[-+\s\p{Sc},.\d]+$/u.test(search)) {
        textMatch.push('ABS(transaction.amount)::text LIKE :amount');
      }
      queryBuilder
        .leftJoin('transaction.transferToAccount', 'transferToAccount')
        .andWhere(`(${textMatch.join(' OR ')})`, {
          search: `%${search.replace(/[\\%_]/g, '\\$&')}%`,
          amount: `%${amountDigits}%`,
        });
    }

    const sortField = filters?.sortBy === 'description' ? 'name' : filters?.sortBy || 'date';
    const sortOrder = filters?.sortOrder || 'DESC';
    queryBuilder
      .orderBy(`transaction.${sortField}`, sortOrder as 'ASC' | 'DESC')
      // Within a day, by time of day where the source gave one.
      .addOrderBy('transaction.time', sortOrder as 'ASC' | 'DESC', 'NULLS LAST')
      // Same-day rows: newest entry first, id keeps offset paging stable.
      .addOrderBy('transaction.createdAt', sortOrder as 'ASC' | 'DESC')
      .addOrderBy('transaction.id', 'ASC');

    queryBuilder
      .take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT))
      .skip(filters?.offset || 0);

    const transactions = await queryBuilder.getMany();

    // Batch fetch related data to avoid N+1 queries
    const transactionIds = transactions.map((t) => t.id);
    const statementIds = transactions.map((t) => t.sourceRef).filter((id): id is string => !!id);

    // Fetch all audit logs for these transactions in one query
    const auditLogsMap = await this.batchFetchAuditLogs(transactionIds);

    // Fetch all document summaries for these transactions in one query
    const documentSummariesMap = await this.batchFetchDocumentSummaries(statementIds);

    // Serialize with pre-fetched data
    const views = await Promise.all(
      transactions.map((transaction) =>
        this.serializeTransactionViewWithData(
          transaction,
          auditLogsMap.get(transaction.id) || [],
          documentSummariesMap.get(transaction.sourceRef ?? '') || null,
        ),
      ),
    );
    return this.withRefundLinks(userId, views);
  }

  /**
   * Adds the cashback/refund link to each view: a purchase gets `refundedAmount` (what came
   * back on it, so its net price is amount - refundedAmount), a refund gets `refundOf` (the
   * purchase it belongs to). Two queries for the whole page.
   */
  private async withRefundLinks<
    T extends { id: string; metadata?: Record<string, unknown> | null },
  >(
    userId: string,
    views: T[],
  ): Promise<
    (T & { refundedAmount: number; refundOf: { id: string; description: string } | null })[]
  > {
    const ids = views.map((v) => v.id);
    const purchaseIds = [
      ...new Set(views.map((v) => v.metadata?.refundOf as string | undefined).filter(Boolean)),
    ] as string[];

    const [totals, purchases]: [
      { purchaseId: string; refunded: string }[],
      Pick<Transaction, 'id' | 'name'>[],
    ] = await Promise.all([
      ids.length
        ? this.transactionRepository
            .createQueryBuilder('t')
            .select("t.metadata->>'refundOf'", 'purchaseId')
            .addSelect('SUM(-t.amount)', 'refunded')
            .where('t.userId = :userId', { userId })
            .andWhere('t.mergedIntoId IS NULL')
            .andWhere("t.metadata->>'refundOf' IN (:...ids)", { ids })
            .groupBy("t.metadata->>'refundOf'")
            .getRawMany<{ purchaseId: string; refunded: string }>()
        : [],
      purchaseIds.length
        ? this.transactionRepository.find({
            where: { id: In(purchaseIds), userId },
            select: { id: true, name: true },
          })
        : [],
    ]);
    const refundedOf = new Map(totals.map((r) => [r.purchaseId, Number(r.refunded)]));
    const purchaseOf = new Map(purchases.map((p) => [p.id, p]));

    return views.map((v) => {
      const purchase = purchaseOf.get(v.metadata?.refundOf as string);
      return {
        ...v,
        refundedAmount: refundedOf.get(v.id) ?? 0,
        refundOf: purchase ? { id: purchase.id, description: purchase.name } : null,
      };
    });
  }

  /**
   * Batch fetch audit logs for multiple transactions to avoid N+1 queries
   */
  private async batchFetchAuditLogs(transactionIds: string[]): Promise<Map<string, AuditLog[]>> {
    if (transactionIds.length === 0) {
      return new Map();
    }

    const auditLogs = await this.auditLogRepository
      .createQueryBuilder('audit')
      .where('audit.entityKind = :entityKind', { entityKind: 'transaction' })
      .andWhere('audit.entityId IN (:...transactionIds)', { transactionIds })
      .orderBy('audit.createdAt', 'DESC')
      .getMany();

    // LedgerGroup by entityId
    const map = new Map<string, AuditLog[]>();
    for (const log of auditLogs) {
      const existing = map.get(log.entityId) || [];
      existing.push(log);
      map.set(log.entityId, existing);
    }

    // Limit to configured audit log limit per transaction
    const { AUDIT_LOG_LIMIT } = TRANSACTION_CONSTANTS;
    for (const [id, logs] of map) {
      map.set(id, logs.slice(0, AUDIT_LOG_LIMIT));
    }

    return map;
  }

  /**
   * Batch fetch document summaries for multiple transactions to avoid N+1 queries
   */
  private async batchFetchDocumentSummaries(
    statementIds: string[],
  ): Promise<Map<string, DocumentProcessingResponse | null>> {
    if (statementIds.length === 0) {
      return new Map();
    }

    const responses = await this.documentProcessingResponseRepository
      .createQueryBuilder('response')
      .where('response.requestId IN (:...statementIds)', { statementIds })
      .orderBy('response.createdAt', 'DESC')
      .getMany();

    // Keep only the most recent response per statementId
    const latestResponses = new Map<string, DocumentProcessingResponse>();
    for (const response of responses) {
      if (response.requestId && !latestResponses.has(response.requestId)) {
        latestResponses.set(response.requestId, response);
      }
    }

    return latestResponses;
  }

  async findOne(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
      relations: {
        account: true,
        category: true,
        tagLinks: { tag: true },
        lineItems: { category: true },
        ledgerEntry: { paidByMember: { user: true }, splits: { member: { user: true } } },
      },
    });
    if (!transaction) throw new NotFoundException('Transaction not found');

    const auditLogsMap = await this.batchFetchAuditLogs([id]);

    const view = await this.serializeTransactionViewWithData(
      transaction,
      auditLogsMap.get(transaction.id) || [],
      null,
    );
    const [linked] = await this.withRefundLinks(userId, [view]);
    return linked;
  }

  async getTransactionSource(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({ where: { id, userId } });
    if (!transaction) throw new NotFoundException('Transaction not found');

    if (!transaction.sourceKind || transaction.sourceKind === TransactionSource.MANUAL) {
      return {
        source: TransactionSource.MANUAL,
        sourceId: null,
        navigationUrl: null,
      };
    }

    const navigationMap: Record<string, string> = {
      [TransactionSource.IMPORT_FILE]: `/import/${transaction.sourceRef}`,
      [TransactionSource.IMPORT_DOCUMENT]: `/import/${transaction.sourceRef}`,
      [TransactionSource.RECURRING]: `/recurring/${transaction.sourceRef}`,
    };

    return {
      source: transaction.sourceKind,
      sourceId: transaction.sourceRef,
      navigationUrl: navigationMap[transaction.sourceKind] || null,
    };
  }

  /** `lean` skips re-reading the full row for the response — bulk callers only need the write. */
  async update(
    id: string,
    userId: string,
    updateDto: UpdateTransactionDto,
    { lean = false }: { lean?: boolean } = {},
  ) {
    return await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const accountRepo = manager.getRepository(Account);

      // Postgres refuses `FOR UPDATE` combined with the outer joins `relations` produces for
      // nullable-side relations (category, tagLinks) — "FOR UPDATE cannot be applied to the
      // nullable side of an outer join". Lock the bare row first, then load relations in a
      // second query; the row lock from the first query already holds for the rest of this
      // DB transaction, so the second read doesn't need (and can't use) its own lock hint.
      const lockedRow = await transactionRepo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedRow) {
        throw new NotFoundException('Transaction not found');
      }

      const transaction = (await transactionRepo.findOne({
        where: { id: lockedRow.id },
        relations: { account: true, category: true, tagLinks: { tag: true } },
      })) as Transaction;

      this.assertVersionCompatibility(transaction, updateDto.version);
      await assertDatesEditable(
        manager,
        userId,
        transaction.date,
        ...(updateDto.date ? [updateDto.date] : []),
      );

      if (
        updateDto.type !== undefined &&
        !Object.values(TransactionType).includes(updateDto.type)
      ) {
        throw new BadRequestException(`Invalid transaction type: ${updateDto.type}`);
      }

      const newType = updateDto.type !== undefined ? updateDto.type : transaction.type;

      // Same line-item pipeline as create; an explicit [] still clears the items.
      const lineItemsPatch =
        updateDto.lineItems === undefined
          ? undefined
          : await buildLineItems(
              manager,
              userId,
              updateDto.lineItems,
              updateDto.amount ??
                updateDto.lineItems.reduce((sum, item) => sum + Number(item.amount), 0),
            );

      if (newType === TransactionType.TRANSFER && lineItemsPatch?.length) {
        throw new BadRequestException('Transfer transactions cannot have line items');
      }

      await this.assertCategoriesExist(manager, userId, [
        updateDto.categoryId,
        ...(lineItemsPatch?.map((item) => item.categoryId) || []),
      ]);

      // Store old values for audit log
      const oldValues = this.serializeTransaction(transaction);

      // When lineItems are provided, the transaction amount is derived from their sum (same
      // rule as create) rather than taken from the caller's `amount` field — an explicit empty
      // array clears line items and falls back to `amount`/the existing amount.
      const newAmount = lineItemsPatch?.length
        ? lineItemsPatch.reduce((sum, item) => sum + Number(item.amount), 0)
        : updateDto.amount !== undefined
          ? updateDto.amount
          : transaction.amount;
      const invalidAmount = amountError(newType, Number(newAmount));
      if (invalidAmount) throw new BadRequestException(invalidAmount);

      const newAccountId =
        updateDto.accountId !== undefined ? updateDto.accountId : transaction.accountId;
      const newAccount =
        newAccountId === transaction.accountId
          ? transaction.account
          : await accountRepo.findOne({ where: { id: newAccountId, userId } });
      if (!newAccount) {
        throw new BadRequestException('Account not found or access denied');
      }
      if (newAccountId !== transaction.accountId && !newAccount.isActive) {
        throw new BadRequestException(
          `Account "${newAccount.name}" is archived and cannot receive transactions. Restore it first.`,
        );
      }
      const newTransferToAccountId = await this.resolveTransferTarget(
        manager,
        userId,
        newType,
        newAccount,
        updateDto.transferToAccountId !== undefined
          ? updateDto.transferToAccountId
          : transaction.transferToAccountId,
      );

      // A refund keeps its purchase link unless it's re-pointed/cleared or stops being a refund.
      const currentRefundOf = (transaction.metadata?.refundOf as string | undefined) ?? null;
      const refundOf =
        updateDto.refundOfTransactionId !== undefined &&
        updateDto.refundOfTransactionId !== currentRefundOf
          ? await this.resolveRefundOf(
              manager,
              userId,
              newType,
              Number(newAmount),
              updateDto.refundOfTransactionId,
            )
          : newType === TransactionType.EXPENSE && Number(newAmount) < 0
            ? (updateDto.refundOfTransactionId ?? currentRefundOf)
            : null;

      // Balances: reverse everything the old version did, then apply the new version — covers
      // amount/type/account changes and transfers (two accounts) with one rule.
      await applyBalanceEffects(manager, transaction, -1);
      await applyBalanceEffects(
        manager,
        {
          type: newType,
          amount: newAmount,
          accountId: newAccountId,
          transferToAccountId: newTransferToAccountId,
        },
        1,
      );

      // Update transaction (exclude version field - it's used for concurrency check but not stored;
      // sourceType/sourceId map onto the entity's sourceKind/sourceRef columns below; tagIds and
      // lineItems are relations, handled separately below; amount is derived above as newAmount)
      /* eslint-disable @typescript-eslint/no-unused-vars -- omit-pattern: excluded keys are intentionally dropped from the patch */
      const {
        version: _unusedVersion,
        sourceType,
        sourceId,
        tagIds,
        lineItems: _rawLineItems,
        amount: _amountFromDto,
        description: statementText,
        ...transactionPatch
      } = updateDto;
      /* eslint-enable @typescript-eslint/no-unused-vars */

      Object.assign(transaction, {
        ...transactionPatch,
        amount: newAmount,
        transferToAccountId: newTransferToAccountId,
        // A loaded relation would win over the changed FK column on save — without clearing
        // `category`, a category change returned success but was never written.
        account: newAccount,
        category: undefined,
        ...(sourceType !== undefined && { sourceKind: sourceType }),
        ...(sourceId !== undefined && { sourceRef: sourceId }),
        updatedByUserId: userId,
        metadata: (() => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { refundOf: _previous, ...metadata } = this.buildMetadataPatch(
            updateDto,
            transaction.metadata || {},
            newAmount,
            userId,
            newType,
            updateDto.currency ?? transaction.currency,
          );
          return refundOf ? { ...metadata, refundOf } : metadata;
        })(),
      });
      if (statementText !== undefined) transaction.description = statementText;
      const updated = await transactionRepo.save(transaction);

      if (lineItemsPatch !== undefined) {
        const lineItemRepo = manager.getRepository(TransactionLineItem);
        await lineItemRepo.delete({ transactionId: id });
        if (lineItemsPatch.length) {
          const newLineItems = lineItemsPatch.map((item, index) =>
            lineItemRepo.create({
              transactionId: id,
              categoryId: item.categoryId || null,
              description: item.description,
              amount: item.amount,
              ...lineItemDetails(item),
              sortOrder: index,
            }),
          );
          await lineItemRepo.save(newLineItems);
        }
      }

      if (tagIds !== undefined) {
        const tagLinkRepo = manager.getRepository(TransactionTag);
        const currentTagIds = new Set((transaction.tagLinks || []).map((link) => link.tagId));
        const nextTagIds = new Set(tagIds);

        const toRemove = [...currentTagIds].filter((tagId) => !nextTagIds.has(tagId));
        const toAdd = [...nextTagIds].filter((tagId) => !currentTagIds.has(tagId));

        if (toRemove.length > 0) {
          await tagLinkRepo.delete({ transactionId: id, tagId: In(toRemove) });
        }
        if (toAdd.length > 0) {
          const validTags = await manager.getRepository(Tag).find({
            where: [
              { id: In(toAdd), userId },
              { id: In(toAdd), userId: IsNull() },
            ],
          });
          await tagLinkRepo.save(
            validTags.map((tag) => tagLinkRepo.create({ transactionId: id, tagId: tag.id })),
          );
        }
      }

      // Best-effort audit log job — a queue/Redis failure here must not roll back an
      // otherwise-valid update, so it's caught and logged rather than left to throw.
      const newValues = this.serializeTransaction(updated);
      try {
        await this.transactionJobsQueue.add(
          'audit-log',
          {
            userId,
            action: AuditAction.UPDATE,
            transactionId: updated.id,
            oldValues,
            newValues,
            description: `Updated transaction: ${updated.description || 'Untitled'}`,
          } as AuditLogJob,
          {
            attempts: 3, // Audit logs are important, retry on failure
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
          },
        );
      } catch (error) {
        this.logger.error(
          `Failed to queue audit-log job for transaction ${updated.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }

      return lean ? updated : (this.findOne(updated.id, userId) as unknown as Transaction);
    });
  }

  async remove(id: string, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      // Pessimistic locking requires an active transaction — this used to run against the
      // plain repository outside of one, which made every delete throw a raw (unwrapped)
      // TypeORM error and surface to the client as a bare 500.
      const transactionRepo = manager.getRepository(Transaction);

      // Postgres refuses `FOR UPDATE` combined with the outer joins `relations` produces for
      // nullable-side relations (category, tagLinks) — "FOR UPDATE cannot be applied to the
      // nullable side of an outer join". Lock the bare row first, then load relations in a
      // second query; the row lock from the first query already holds for the rest of this
      // DB transaction, so the second read doesn't need (and can't use) its own lock hint.
      const lockedRow = await transactionRepo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedRow) {
        throw new NotFoundException('Transaction not found');
      }

      const transaction = (await transactionRepo.findOne({
        where: { id: lockedRow.id },
        relations: { account: true, category: true, tagLinks: { tag: true } },
      })) as Transaction;

      await assertDatesEditable(manager, userId, transaction.date);

      // Store old values for audit log
      const oldValues = this.serializeTransaction(transaction);

      await applyBalanceEffects(manager, transaction, -1);

      await transactionRepo.softDelete(id);
      const deleted = transaction;

      // Create audit log
      await this.auditService.logTransactionChange(
        userId,
        AuditAction.DELETE,
        deleted.id,
        oldValues,
        null,
        `Deleted transaction: ${transaction.description || 'Untitled'}`,
      );

      return this.serializeTransactionView(deleted);
    });
  }

  /** Undoes `remove`: brings a soft-deleted row back and re-applies it to balances. No-op if live. */
  async restore(id: string, userId: string) {
    return this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      const row = await transactionRepo.findOne({
        where: { id, userId },
        withDeleted: true,
        lock: { mode: 'pessimistic_write' },
      });
      if (!row) throw new NotFoundException('Transaction not found');
      if (!row.deletedAt) return;
      await assertDatesEditable(manager, userId, row.date);

      await transactionRepo.restore(id);
      await applyBalanceEffects(manager, row, 1);
      await this.auditService.logTransactionChange(
        userId,
        AuditAction.CREATE,
        id,
        null,
        null,
        `Restored transaction: ${row.description || 'Untitled'}`,
      );
    });
  }

  async bulkRemove(userId: string, ids: string[]) {
    const uniqueIds = [...new Set(ids)];

    const results = [];
    const errors = [];

    for (const id of uniqueIds) {
      try {
        const result = await this.remove(id, userId);
        results.push(result);
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }

    return {
      deletedCount: results.length,
      ids: results.map((result: any) => result.id),
      errors: errors.length > 0 ? errors : undefined,
    };
  }

  /**
   * Applies many patches + deletes in one call (AI bulk edit / MCP). Each item runs through
   * the normal `update`/`remove` path in its own DB transaction, so one bad row is reported
   * in `errors` instead of rolling back the rest. The run is saved to the change history
   * (`change_sets`), so it can be reverted from "Past changes".
   */
  async bulkApply(
    userId: string,
    {
      updates = [],
      deleteIds = [],
      label = 'AI bulk edit',
    }: {
      updates?: ({ id: string } & UpdateTransactionDto)[];
      deleteIds?: string[];
      label?: string;
    },
  ) {
    const updatedIds: string[] = [];
    const errors: { id: string; error: string }[] = [];
    const changes: ChangeRecord[] = [];

    // Everything an AI edit may change, so a revert puts the row back exactly.
    const before = new Map(
      (updates.length
        ? await this.transactionRepository.find({
            where: { userId, id: In(updates.map((u) => u.id)) },
            select: {
              id: true,
              name: true,
              metadata: true,
              notes: true,
              categoryId: true,
              date: true,
              amount: true,
              type: true,
              accountId: true,
              transferToAccountId: true,
              merchantName: true,
            },
          })
        : []
      ).map((t) => [
        t.id,
        {
          name: t.name,
          description: t.description,
          notes: t.notes,
          categoryId: t.categoryId,
          // Same day the user saw, as the YYYY-MM-DD string `update` takes.
          date:
            typeof t.date === 'string'
              ? (t.date as string).slice(0, 10)
              : format(t.date as Date, 'yyyy-MM-dd'),
          amount: Number(t.amount),
          type: t.type,
          accountId: t.accountId,
          transferToAccountId: t.transferToAccountId,
          merchantName: t.merchantName,
        },
      ]),
    );

    for (const { id, ...patch } of updates) {
      try {
        await this.update(id, userId, patch, { lean: true });
        updatedIds.push(id);
        changes.push({ entity: 'transaction', id, action: 'update', before: before.get(id) });
      } catch (error) {
        errors.push({ id, error: error.message });
      }
    }

    const deleted = deleteIds.length
      ? await this.bulkRemove(userId, deleteIds)
      : { deletedCount: 0, ids: [] as string[], errors: undefined };
    for (const id of deleted.ids) changes.push({ entity: 'transaction', id, action: 'delete' });

    const changeSet = changes.length
      ? await this.changeSetRepository.save(
          this.changeSetRepository.create({
            userId,
            source: BULK_EDIT_CHANGE_SOURCE,
            label: label.slice(0, 255),
            changes,
            summary: { updated: updatedIds.length, deleted: deleted.deletedCount },
          }),
        )
      : null;

    const allErrors = [...errors, ...(deleted.errors || [])];
    return {
      updatedCount: updatedIds.length,
      updatedIds,
      deletedCount: deleted.deletedCount,
      deletedIds: deleted.ids,
      errors: allErrors.length > 0 ? allErrors : undefined,
      changeSetId: changeSet?.id ?? null,
    };
  }

  /**
   * Trading: money sent to a broker and received back is neither spending nor income — only the
   * profit/loss is. Each selected row becomes a transfer with the trading account (out of the
   * bank = to the broker, into the bank = from it), and when the trades are closed the net
   * (received − sent) is booked once on the trading account as income (profit) or expense
   * (loss), which also brings that account back to zero. Saved as one revertible change set.
   */
  async settleTrades(
    userId: string,
    {
      transactionIds,
      tradingAccountId,
      bookProfitLoss = false,
    }: { transactionIds: string[]; tradingAccountId: string; bookProfitLoss?: boolean },
  ) {
    const trading = await this.dataSource
      .getRepository(Account)
      .findOne({ where: { id: tradingAccountId, userId }, select: { id: true, name: true } });
    if (!trading) throw new NotFoundException('Trading account not found');

    const rows = await this.transactionRepository.find({
      where: { userId, id: In(transactionIds), mergedIntoId: IsNull() },
      select: {
        id: true,
        type: true,
        amount: true,
        date: true,
        accountId: true,
        transferToAccountId: true,
        categoryId: true,
      },
    });
    const invalid = rows.find(
      (t) => t.type === TransactionType.TRANSFER || t.accountId === tradingAccountId,
    );
    if (rows.length !== new Set(transactionIds).size || invalid) {
      throw new BadRequestException(
        'Select only income/expense rows of your other accounts (not transfers, not the trading account itself)',
      );
    }

    const changes: ChangeRecord[] = [];
    let net = 0;
    for (const t of rows) {
      const amount = Math.abs(Number(t.amount));
      // A refund (negative expense) is money in, like income.
      const inflow = t.type === TransactionType.INCOME || Number(t.amount) < 0;
      net += inflow ? amount : -amount;
      await this.update(t.id, userId, {
        type: TransactionType.TRANSFER,
        amount,
        accountId: inflow ? tradingAccountId : t.accountId,
        transferToAccountId: inflow ? t.accountId : tradingAccountId,
        categoryId: null,
      } as UpdateTransactionDto);
      changes.push({
        entity: 'transaction',
        id: t.id,
        action: 'update',
        before: { ...transactionSnapshot(t), categoryId: t.categoryId },
      });
    }

    net = Math.round(net * 100) / 100;
    if (bookProfitLoss && net !== 0) {
      const lastDate = rows.map((t) => new Date(t.date)).sort((a, b) => +b - +a)[0];
      const [row] = await this.createBatchFromIngestion(userId, [
        {
          accountId: tradingAccountId,
          type: net > 0 ? TransactionType.INCOME : TransactionType.EXPENSE,
          amount: Math.abs(net),
          date: lastDate,
          description: net > 0 ? 'Trading profit' : 'Trading loss',
          notes: `Net of ${rows.length} trading transfers`,
          source: TransactionSource.MANUAL,
        },
      ]);
      changes.push({ entity: 'transaction', id: row.id, action: 'create' });
    }

    const changeSet = await this.changeSetRepository.save(
      this.changeSetRepository.create({
        userId,
        source: TRADING_CHANGE_SOURCE,
        label: `Trading via ${trading.name}`.slice(0, 255),
        changes,
        summary: { updated: rows.length, created: changes.length - rows.length },
      }),
    );
    return {
      converted: rows.length,
      profitLoss: net,
      booked: bookProfitLoss && net !== 0,
      changeSetId: changeSet.id,
    };
  }

  async addAttachments(id: string, userId: string, files: Express.Multer.File[]) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const storedFiles = await Promise.all(
      files.map((file) => this.storageService.storeUploadedFile(file, { folder: 'transactions' })),
    );

    const existingAttachments = this.extractAttachments(transaction.metadata);
    const nextAttachments = [
      ...existingAttachments,
      ...storedFiles.map((storedFile) => ({
        id: storedFile.storageKey,
        fileName: storedFile.fileName,
        originalFileName: storedFile.originalFileName,
        mimeType: storedFile.mimeType,
        storageKey: storedFile.storageKey,
        url: storedFile.url,
      })),
    ];

    transaction.attachments = nextAttachments.map((attachment) => attachment.storageKey);
    transaction.metadata = {
      ...(transaction.metadata || {}),
      attachments: nextAttachments,
    };

    await this.transactionRepository.save(transaction);

    await this.auditService.logTransactionChange(
      userId,
      AuditAction.UPDATE,
      transaction.id,
      null,
      { attachmentsAdded: nextAttachments.length },
      `Added ${storedFiles.length} attachment(s) to transaction: ${transaction.description}`,
    );

    return this.findOne(transaction.id, userId);
  }

  async getAttachments(id: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    return attachments;
  }

  async getAttachment(id: string, fileId: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    const attachment = attachments.find((a) => a.id === fileId || a.storageKey === fileId);

    if (!attachment) {
      throw new NotFoundException('Attachment not found');
    }

    return attachment;
  }

  async getAttachmentUrl(id: string, fileId: string, userId: string) {
    const attachment = await this.getAttachment(id, fileId, userId);

    // Get signed URL if available
    const url = await this.storageService.getFileUrl(attachment.storageKey, 3600);

    return {
      ...attachment,
      url,
    };
  }

  async deleteAttachment(id: string, fileId: string, userId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const attachments = this.extractAttachments(transaction.metadata);
    const attachmentIndex = attachments.findIndex(
      (a) => a.id === fileId || a.storageKey === fileId,
    );

    if (attachmentIndex === -1) {
      throw new NotFoundException('Attachment not found');
    }

    const [removedAttachment] = attachments.splice(attachmentIndex, 1);

    // Delete from storage
    try {
      await this.storageService.deleteFile(removedAttachment.storageKey);
    } catch (error) {
      // Continue even if storage deletion fails
      Logger.warn(`Failed to delete file from storage: ${removedAttachment.storageKey}`);
    }

    // Update transaction
    transaction.attachments = attachments.map((a) => a.storageKey);
    transaction.metadata = {
      ...(transaction.metadata || {}),
      attachments,
    };

    await this.transactionRepository.save(transaction);

    await this.auditService.logTransactionChange(
      userId,
      AuditAction.UPDATE,
      transaction.id,
      null,
      { attachmentDeleted: removedAttachment.fileName },
      `Deleted attachment: ${removedAttachment.fileName} from transaction: ${transaction.description}`,
    );

    return { success: true, deleted: removedAttachment };
  }

  private extractAttachments(metadata: Record<string, any>): any[] {
    if (!metadata || !metadata.attachments) {
      return [];
    }
    return metadata.attachments;
  }

  /** Product names the AI gave this user's items, most recently bought first: fed back into
   * prompts so the same thing keeps one name across shops and receipts. */
  async knownProducts(userId: string, limit = 150): Promise<string[]> {
    const rows = await this.lineItemRepository
      .createQueryBuilder('li')
      .innerJoin('li.transaction', 't')
      .select('li.product', 'product')
      .addSelect('MAX(t.date)', 'last')
      .where('t.userId = :userId', { userId })
      .andWhere('t.deletedAt IS NULL')
      .andWhere('li.product IS NOT NULL')
      .groupBy('li.product')
      .orderBy('last', 'DESC')
      .limit(limit)
      .getRawMany<{ product: string }>();
    return rows.map((r) => r.product);
  }

  async getStats(userId: string, startDate: Date, endDate: Date) {
    // Use SQL aggregation instead of fetching all records and filtering in JS
    const stats = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select('transaction.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(transaction.amount), 0)', 'total')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.deletedAt IS NULL')
      .andWhere('transaction.date BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      })
      .groupBy('transaction.type')
      .getRawMany();

    let income = 0;
    let expense = 0;
    let transactionCount = 0;

    for (const row of stats) {
      const amount = parseFloat(row.total) || 0;
      transactionCount += parseInt(row.count, 10) || 0;

      if (row.type === TransactionType.INCOME) {
        income = amount;
      } else if (row.type === TransactionType.EXPENSE) {
        expense = amount;
      }
    }

    return {
      income,
      expense,
      savings: income - expense,
      transactionCount,
    };
  }

  async recordSettlement(
    id: string,
    userId: string,
    settlementDto: RecordTransactionSettlementDto,
  ) {
    return this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);
      // Postgres refuses `FOR UPDATE` combined with the outer joins `relations` produces for
      // nullable-side relations (category, tagLinks) — lock the bare row first, then load
      // relations separately; see remove()/update() for the full explanation.
      const lockedRow = await transactionRepo.findOne({
        where: { id, userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!lockedRow) {
        throw new NotFoundException('Transaction not found');
      }

      const transaction = (await transactionRepo.findOne({
        where: { id: lockedRow.id },
        relations: { account: true, category: true, tagLinks: true },
      })) as Transaction;

      const oldValues = this.serializeTransaction(transaction);
      const metadata = (transaction.metadata as Record<string, unknown>) || {};
      const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);

      transaction.metadata = {
        ...(metadata || {}),
        collaboration: this.collaborationService.appendSettlementRecord(
          metadata.collaboration,
          {
            ...settlementDto,
            recordedAt: settlementDto.recordedAt || new Date().toISOString(),
            recordedByUserId: userId,
          },
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        ),
      };

      const saved = await transactionRepo.save(transaction);
      const serialized = this.serializeTransaction(saved);

      await this.auditService.logTransactionChange(
        userId,
        AuditAction.UPDATE,
        saved.id,
        oldValues,
        serialized,
        `Recorded settlement for transaction: ${saved.description || 'Untitled'}`,
      );

      return this.findOne(saved.id, userId);
    });
  }

  /**
   * Merge duplicate transactions
   */
  async mergeTransactions(
    userId: string,
    primaryTransactionId: string,
    duplicateTransactionIds: string[],
  ) {
    return await this.dataSource.transaction(async (manager) => {
      const transactionRepo = manager.getRepository(Transaction);

      // Validate primary transaction
      const primaryTransaction = await transactionRepo.findOne({
        where: { id: primaryTransactionId, userId },
      });

      if (!primaryTransaction) {
        throw new NotFoundException('Primary transaction not found');
      }

      if (primaryTransaction.mergedIntoId) {
        throw new BadRequestException('Cannot merge into an already merged transaction');
      }

      // Validate duplicate transactions
      const duplicateTransactions = await transactionRepo.find({
        where: {
          id: In(duplicateTransactionIds),
          userId,
        },
      });

      if (duplicateTransactions.length !== duplicateTransactionIds.length) {
        throw new BadRequestException(
          'Some duplicate transactions not found or do not belong to user',
        );
      }

      // Check if any duplicate is already merged
      const alreadyMerged = duplicateTransactions.find((t) => t.mergedIntoId !== null);
      if (alreadyMerged) {
        throw new BadRequestException('Cannot merge already merged transactions');
      }

      // Mark duplicates as merged and reverse balances atomically
      const now = new Date();
      for (const duplicate of duplicateTransactions) {
        // isMerged flag removed — mergedIntoId serves as merge indicator
        duplicate.mergedIntoId = primaryTransactionId;
        duplicate.mergedAt = now;

        // Reverse balance change for merged transaction atomically
        await applyBalanceEffects(manager, duplicate, -1);
      }

      await transactionRepo.save(duplicateTransactions);

      // Queue batch audit logs (after transaction commits)
      const auditLogs: AuditLogJob[] = duplicateTransactions.map((duplicate) => ({
        userId,
        action: AuditAction.UPDATE,
        transactionId: duplicate.id,
        oldValues: this.serializeTransaction(duplicate),
        newValues: {
          ...this.serializeTransaction(duplicate),
          mergedIntoId: primaryTransactionId,
        },
        description: `Merged transaction into ${primaryTransaction.description || primaryTransactionId}`,
      }));

      await this.transactionJobsQueue.add(
        'batch-audit-log',
        { logs: auditLogs },
        {
          attempts: 3, // Audit logs are important, retry on failure
          backoff: {
            type: 'exponential',
            delay: 2000,
          },
        },
      );

      // Return the primary transaction with merge info
      return {
        ...primaryTransaction,
        mergedCount: duplicateTransactionIds.length,
        mergedTransactionIds: duplicateTransactionIds,
      };
    });
  }

  /**
   * Unmerge a previously merged transaction
   */
  async unmergeTransaction(userId: string, transactionId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    if (!transaction.mergedIntoId) {
      throw new BadRequestException('Transaction is not merged');
    }

    // Check if merge was within last 30 days (safety measure)
    const daysSinceMerge = Math.floor(
      (Date.now() - transaction.mergedAt.getTime()) / (1000 * 60 * 60 * 24),
    );

    if (daysSinceMerge > 30) {
      throw new BadRequestException('Cannot unmerge transaction older than 30 days');
    }

    // Restore transaction
    // isMerged flag removed — clearing mergedIntoId
    transaction.mergedIntoId = undefined;
    transaction.mergedAt = undefined;

    // Restore balance
    await applyBalanceEffects(this.dataSource.manager, transaction, 1);

    const restored = await this.transactionRepository.save(transaction);

    // Create audit log
    await this.auditService.createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityKind: 'transaction' as any,
      entityId: restored.id,
      metadata: { description: `Unmerged transaction: ${transaction.description || 'Untitled'}` },
    } as any);

    return restored;
  }

  /**
   * Mark two transactions as not duplicates (add to exclusion list)
   */
  async markAsNotDuplicate(userId: string, transactionId: string, comparedWithId: string) {
    const transaction = await this.transactionRepository.findOne({
      where: { id: transactionId, userId },
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    const comparedWith = await this.transactionRepository.findOne({
      where: { id: comparedWithId, userId },
    });

    if (!comparedWith) {
      throw new NotFoundException('Compared transaction not found');
    }

    // Add to exclusion list for both transactions
    if (!transaction.duplicateExclusionIds) {
      transaction.duplicateExclusionIds = [];
    }
    if (!transaction.duplicateExclusionIds.includes(comparedWithId)) {
      transaction.duplicateExclusionIds.push(comparedWithId);
    }

    if (!comparedWith.duplicateExclusionIds) {
      comparedWith.duplicateExclusionIds = [];
    }
    if (!comparedWith.duplicateExclusionIds.includes(transactionId)) {
      comparedWith.duplicateExclusionIds.push(transactionId);
    }

    await this.transactionRepository.save([transaction, comparedWith]);

    return { success: true, message: 'Transactions marked as not duplicates' };
  }

  /**
   * Get merged transactions for a primary transaction
   */
  async getMergedTransactions(userId: string, primaryTransactionId: string) {
    const mergedTransactions = await this.transactionRepository.find({
      where: {
        userId,
        mergedIntoId: primaryTransactionId,
      },
      relations: { account: true, category: true },
    });

    return Promise.all(
      mergedTransactions.map((transaction) => this.serializeTransactionView(transaction)),
    );
  }

  /** Rejects category IDs that don't exist or belong to a different user (categories with a
   * null userId are global/shared and always valid). Used for both the transaction's own
   * categoryId and each line item's categoryId, on create and update. */
  /**
   * The destination of a transfer, validated: required for a transfer, must be another active
   * account of the user in the same currency. Non-transfers always get `null` (a DB check
   * enforces that `transfer_to_account_id` is set exactly when the type is transfer).
   */
  private async resolveTransferTarget(
    manager: EntityManager,
    userId: string,
    type: string,
    from: Account,
    transferToAccountId: string | null | undefined,
  ): Promise<string | null> {
    if (type !== TransactionType.TRANSFER) return null;
    if (!transferToAccountId) {
      throw new BadRequestException('A transfer needs the account the money goes to');
    }
    if (transferToAccountId === from.id) {
      throw new BadRequestException('A transfer must go to a different account');
    }
    const to = await manager.getRepository(Account).findOne({
      where: { id: transferToAccountId, userId },
    });
    if (!to) throw new BadRequestException('Transfer account not found or access denied');
    if (!to.isActive) {
      throw new BadRequestException(
        `Account "${to.name}" is archived and cannot receive transfers. Restore it first.`,
      );
    }
    // ponytail: same-currency only; cross-currency needs a second (received) amount column.
    if (to.currency !== from.currency) {
      throw new BadRequestException(
        'Transfers between accounts in different currencies are not supported yet',
      );
    }
    return to.id;
  }

  /**
   * The purchase a refund/cashback belongs to, validated: only a refund (negative expense) can
   * point at one, and it must be one of the user's positive expenses.
   */
  private async resolveRefundOf(
    manager: EntityManager,
    userId: string,
    type: string,
    amount: number,
    purchaseId: string | null | undefined,
  ): Promise<string | null> {
    if (!purchaseId) return null;
    if (type !== TransactionType.EXPENSE || amount >= 0) {
      throw new BadRequestException(
        'Only a refund (a negative expense) can be linked to a purchase',
      );
    }
    const purchase = await manager.getRepository(Transaction).findOne({
      where: { id: purchaseId, userId },
      select: { id: true, type: true, amount: true },
    });
    if (!purchase || purchase.type !== TransactionType.EXPENSE || Number(purchase.amount) <= 0) {
      throw new BadRequestException('The linked purchase must be one of your expenses');
    }
    return purchase.id;
  }

  private async assertCategoriesExist(
    manager: EntityManager,
    userId: string,
    categoryIds: (string | null | undefined)[],
  ): Promise<void> {
    const uniqueIds = [...new Set(categoryIds.filter((id): id is string => !!id))];
    if (!uniqueIds.length) {
      return;
    }

    const categoryRepo = manager.getRepository(Category);
    const found = await categoryRepo.find({
      where: [
        { id: In(uniqueIds), userId },
        { id: In(uniqueIds), userId: IsNull() },
      ],
    });

    if (found.length !== uniqueIds.length) {
      const foundIds = new Set(found.map((c) => c.id));
      const missing = uniqueIds.filter((id) => !foundIds.has(id));
      throw new BadRequestException(
        `Invalid or inaccessible category ID(s): ${missing.join(', ')}`,
      );
    }
  }

  private buildMetadataPatch(
    dto: Partial<CreateTransactionDto & UpdateTransactionDto>,
    current: Record<string, any> = {},
    amount?: number,
    ownerUserId?: string,
    transactionType?: string,
    currency?: string | null,
  ) {
    const metadataPatch = { ...((dto as any).contextSnapshot || {}) };
    const reservedKeys = [
      'attachments',
      'ownerUserId',
      'reviewNotes',
      'reviewRequired',
      'scope',
      'sourceId',
      'sourceType',
      'status',
      'userId',
      'version',
    ];

    reservedKeys.forEach((key) => {
      if (key in metadataPatch) {
        delete metadataPatch[key];
      }
    });

    const nextMetadata = {
      ...current,
      ...metadataPatch,
    };

    if (dto.scope !== undefined) nextMetadata.scope = dto.scope;
    if (dto.status !== undefined) nextMetadata.status = dto.status;
    if (dto.reviewRequired !== undefined) nextMetadata.reviewRequired = dto.reviewRequired;
    if (dto.reviewNotes !== undefined) nextMetadata.reviewNotes = dto.reviewNotes;

    if (metadataPatch.collaboration !== undefined || current?.collaboration) {
      const scope = (dto.scope || current?.scope || this.mapTypeToScope(transactionType)) as
        | TransactionScope
        | undefined;

      delete nextMetadata.collaboration;

      if (scope && ownerUserId && amount !== undefined) {
        nextMetadata.collaboration = this.collaborationService.normalizeCollaboration(
          (metadataPatch.collaboration || current?.collaboration) as Record<string, any>,
          {
            amount,
            scope,
            ownerUserId,
            currency,
          },
        );
      }
    }

    return nextMetadata;
  }

  private assertVersionCompatibility(transaction: Transaction, expectedVersion?: number) {
    if (expectedVersion === undefined || expectedVersion === null) {
      return;
    }

    if (transaction.version !== expectedVersion) {
      throw new ConflictException({
        message: 'Transaction has been updated since you last loaded it.',
        code: 'TRANSACTION_VERSION_CONFLICT',
        currentVersion: transaction.version,
        expectedVersion,
      });
    }
  }

  private async loadTransactionsForSideEffects(userId: string, ids: string[]) {
    const uniqueIds = [...new Set(ids)];
    const transactions = await this.transactionRepository.find({
      where: {
        id: In(uniqueIds),
        userId,
      },
      relations: {
        account: true,
        category: true,
        tagLinks: { tag: true },
        lineItems: { category: true },
      },
    });

    const byId = new Map(transactions.map((transaction) => [transaction.id, transaction]));
    return uniqueIds.map((id) => {
      const transaction = byId.get(id);
      if (!transaction) {
        throw new NotFoundException(`Transaction ${id} not found after creation`);
      }
      return transaction;
    });
  }

  /**
   * Runs after the DB transaction that creates `transactions` has already committed, so a
   * failure here (e.g. Redis being unreachable for the job queue) must never surface as a
   * failed create — the caller would retry a transaction that already exists. Each side
   * effect is isolated and logged instead of thrown.
   */
  private async runPostCreateSideEffects(
    userId: string,
    transactions: Transaction[],
    queuePatterns: boolean = true,
  ) {
    for (const transaction of transactions) {
      try {
        await this.auditService.logTransactionChange(
          userId,
          AuditAction.CREATE,
          transaction.id,
          null,
          this.serializeTransaction(transaction),
          `Created transaction: ${transaction.description || 'Untitled'}`,
        );
      } catch (error) {
        this.logger.error(
          `Audit log write failed for transaction ${transaction.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }

      if (queuePatterns) {
        try {
          await this.transactionJobsQueue.add(
            'pattern-learning',
            { transactionId: transaction.id } as PatternLearningJob,
            {
              attempts: 1,
              removeOnComplete: true,
              removeOnFail: true,
            },
          );
        } catch (error) {
          this.logger.error(
            `Failed to queue pattern-learning job for transaction ${transaction.id}`,
            error instanceof Error ? error.stack : String(error),
          );
        }
      }
    }
  }

  private async serializeTransactionView(transaction: Transaction) {
    const metadata = (transaction.metadata as Record<string, unknown>) || {};
    const documentSummary = await this.getDocumentSummary(transaction);
    const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);
    const collaboration = metadata.collaboration
      ? this.collaborationService.normalizeCollaboration(
          metadata.collaboration as Record<string, unknown>,
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        )
      : null;
    const { AUDIT_LOG_LIMIT } = TRANSACTION_CONSTANTS;
    const activity = await this.auditLogRepository.find({
      where: { entityKind: 'transaction' as any, entityId: transaction.id },
      order: { createdAt: 'DESC' },
      take: AUDIT_LOG_LIMIT,
    });

    return {
      ...transaction,
      direction: transaction.type,
      scope,
      status: (metadata.status as TransactionStatus) || TransactionStatus.CONFIRMED,
      reviewRequired:
        (metadata.reviewRequired as boolean) ??
        metadata.status === TransactionStatus.PENDING_REVIEW,
      reviewNotes: (metadata.reviewNotes as string | null) || null,
      /** Set by Statement Sync when a bank statement confirmed this transaction. */
      statementVerification:
        (metadata.statementVerification as { at: string; label: string } | undefined) ?? null,
      ownerUserId: transaction.userId,
      merchantName: transaction.merchantName,
      paidBy: this.buildPaidBy(transaction),
      documentSummary,
      collaboration,
      tags: this.mapTagLinks(transaction),
      attachments: this.extractAttachments(metadata),
      attachmentCount: this.extractAttachments(metadata).length,
      activity: activity.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actorUserId: entry.userId,
        description: (entry.metadata as any)?.description || null,
        createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
        changes: {
          oldValues: entry.oldValue || null,
          newValues: entry.newValue || null,
        },
      })),
    };
  }

  /**
   * "Paid by" is a read-time projection, not a stored column: a linked LedgerEntry means the
   * transaction is shared, so we show who paid + everyone splitting it; otherwise fall back to
   * the account, exactly like a personal transaction shows today.
   */
  private buildPaidBy(transaction: Transaction) {
    const entry = transaction.ledgerEntry;
    if (entry?.paidByMember) {
      const payer = entry.paidByMember;
      return {
        kind: 'participant' as const,
        id: payer.id,
        name: payer.displayLabel,
        userId: payer.userId || null,
        participants: (entry.splits || []).map((split) => ({
          memberId: split.memberId,
          name: split.member?.displayLabel || split.memberId,
          userId: split.member?.userId || null,
          shareAmount: Number(split.shareAmount),
        })),
      };
    }

    if (transaction.account) {
      return {
        kind: 'account' as const,
        id: transaction.account.id,
        name: transaction.account.name,
        iconKey: transaction.account.icon || transaction.account.type,
      };
    }

    return null;
  }

  private deriveScope(transaction: Transaction) {
    if (transaction.ledgerEntryId) return TransactionScope.GROUP;
    return TransactionScope.PERSONAL;
  }

  private mapTypeToScope(type?: string) {
    if (type === 'lend') return TransactionScope.LEND;
    if (type === 'borrow') return TransactionScope.BORROW;
    return undefined;
  }

  private async getDocumentSummary(
    transaction: Transaction,
  ): Promise<Record<string, unknown> | null> {
    if (!transaction.sourceRef) {
      return (
        ((transaction.metadata as Record<string, unknown>)?.documentSummary as Record<
          string,
          unknown
        > | null) || null
      );
    }

    const response = await this.documentProcessingResponseRepository.findOne({
      where: { requestId: transaction.sourceRef! },
      order: { createdAt: 'DESC' },
    });

    const extractedData = response?.userEditedData || response?.extractedData;
    if (!extractedData) {
      return (
        ((transaction.metadata as Record<string, unknown>)?.documentSummary as Record<
          string,
          unknown
        > | null) || null
      );
    }

    const extracted = extractedData as Record<string, unknown>;
    return {
      merchantName: (extracted.merchantName as string) || (extracted.vendorName as string) || null,
      invoiceNumber:
        (extracted.invoiceNumber as string) || (extracted.receiptNumber as string) || null,
      documentDate: (extracted.date as string) || null,
      subtotal: (extracted.subtotal as number) || null,
      tax: (extracted.tax as number) || null,
      tip: (extracted.tip as number) || null,
      discount: (extracted.discount as number) || null,
      total: (extracted.total as number) || (extracted.amount as number) || transaction.amount,
      currency: (extracted.currency as string) || transaction.currency,
      lineItems: (extracted.items as unknown[]) || [],
      provider: response?.provider || null,
      confidence: response?.confidence || null,
      requestId: transaction.sourceRef,
      responseId: response?.id || null,
    };
  }

  /**
   * Optimized serialize method that uses pre-fetched audit logs and document summaries
   * to avoid N+1 queries when loading multiple transactions
   */
  private async serializeTransactionViewWithData(
    transaction: Transaction,
    activity: AuditLog[],
    documentSummary: DocumentProcessingResponse | null,
  ) {
    const metadata = (transaction.metadata as Record<string, unknown>) || {};
    const scope = (metadata.scope as TransactionScope) || this.deriveScope(transaction);

    // Build document summary from pre-fetched data
    const resolvedDocumentSummary = documentSummary
      ? this.buildDocumentSummaryFromResponse(transaction, documentSummary)
      : (metadata.documentSummary as DocumentProcessingResponse | null) || null;

    const collaboration = metadata.collaboration
      ? this.collaborationService.normalizeCollaboration(
          metadata.collaboration as Record<string, unknown>,
          {
            amount: Number(transaction.amount),
            scope,
            ownerUserId: transaction.userId,
            currency: transaction.currency,
          },
        )
      : null;

    return {
      ...transaction,
      direction: transaction.type,
      scope,
      status: (metadata.status as TransactionStatus) || TransactionStatus.CONFIRMED,
      reviewRequired:
        (metadata.reviewRequired as boolean) ??
        metadata.status === TransactionStatus.PENDING_REVIEW,
      reviewNotes: (metadata.reviewNotes as string | null) || null,
      /** Set by Statement Sync when a bank statement confirmed this transaction. */
      statementVerification:
        (metadata.statementVerification as { at: string; label: string } | undefined) ?? null,
      ownerUserId: transaction.userId,
      merchantName: transaction.merchantName,
      paidBy: this.buildPaidBy(transaction),
      documentSummary: resolvedDocumentSummary,
      collaboration,
      tags: this.mapTagLinks(transaction),
      attachments: this.extractAttachments(metadata),
      attachmentCount: this.extractAttachments(metadata).length,
      activity: activity.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actorUserId: entry.userId,
        description: (entry.metadata as any)?.description || null,
        createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
        changes: {
          oldValues: entry.oldValue || null,
          newValues: entry.newValue || null,
        },
      })),
    };
  }

  /**
   * Build document summary object from pre-fetched response
   */
  private buildDocumentSummaryFromResponse(
    transaction: Transaction,
    response: DocumentProcessingResponse,
  ): Record<string, any> | null {
    const extractedData = response.userEditedData || response.extractedData;
    if (!extractedData) {
      return transaction.metadata?.documentSummary || null;
    }

    return {
      merchantName: extractedData.merchantName || extractedData.vendorName || null,
      invoiceNumber: extractedData.invoiceNumber || extractedData.receiptNumber || null,
      documentDate: extractedData.date || null,
      subtotal: extractedData.subtotal || null,
      tax: extractedData.tax || null,
      tip: extractedData.tip || null,
      discount: extractedData.discount || null,
      total: extractedData.total || extractedData.amount || transaction.amount,
      currency: extractedData.currency || transaction.currency,
      lineItems: extractedData.items || [],
      provider: response.provider || null,
      confidence: response.confidence || null,
      requestId: transaction.sourceRef,
      responseId: response.id || null,
    };
  }

  private mapTagLinks(transaction: Transaction): { id: string; name?: string }[] {
    return (transaction.tagLinks || []).map((link) => ({
      id: link.tagId,
      name: link.tag?.name,
    }));
  }

  /**
   * Serialize transaction for audit logging
   * Extracts relevant fields and formats relations
   */
  private serializeTransaction(transaction: Transaction): Record<string, any> {
    return {
      id: transaction.id,
      amount: transaction.amount,
      description: transaction.description,
      type: transaction.type,
      date: transaction.date,
      category: transaction.category
        ? {
            id: transaction.categoryId,
            name: transaction.category.name,
          }
        : { id: transaction.categoryId },
      account: transaction.account
        ? {
            id: transaction.accountId,
            name: transaction.account.name,
          }
        : { id: transaction.accountId },
      tags: this.mapTagLinks(transaction),
      notes: transaction.notes,
      location: transaction.location,
      status: transaction.metadata?.status || TransactionStatus.CONFIRMED,
      scope: transaction.metadata?.scope || this.deriveScope(transaction),
      version: transaction.version,
    };
  }

  // ==================== Scheduled Maintenance ====================

  /**
   * Clean orphaned storage files
   * Runs daily at 2 AM to find and delete files that exist in storage
   * but are no longer referenced in any transaction's metadata
   */
  @Cron(CronExpression.EVERY_DAY_AT_2AM)
  async cleanupOrphanedStorageFiles(): Promise<void> {
    this.logger.log('Starting orphaned storage files cleanup...');

    try {
      // Get all storage keys currently referenced in transactions
      const referencedKeys = await this.getAllReferencedStorageKeys();

      // Get all files in the transactions storage folder
      const storedFiles = (await this.storageService.listFiles?.('transactions')) || [];

      // Find orphaned files (in storage but not in database)
      const orphanedFiles = storedFiles.filter((file) => !referencedKeys.has(file));

      if (orphanedFiles.length === 0) {
        this.logger.log('No orphaned storage files found');
        return;
      }

      this.logger.log(`Found ${orphanedFiles.length} orphaned storage files, deleting...`);

      // Delete orphaned files
      let deletedCount = 0;
      for (const file of orphanedFiles) {
        try {
          await this.storageService.deleteFile(file);
          deletedCount++;
        } catch (error) {
          this.logger.warn(
            `Failed to delete orphaned file ${file}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }

      this.logger.log(`Successfully deleted ${deletedCount} orphaned storage files`);
    } catch (error) {
      this.logger.error(
        'Failed to cleanup orphaned storage files',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  /**
   * Get all storage keys currently referenced in transaction attachments
   */
  private async getAllReferencedStorageKeys(): Promise<Set<string>> {
    const transactions = await this.transactionRepository
      .createQueryBuilder('transaction')
      .select(['transaction.metadata'])
      .where('transaction.metadata IS NOT NULL')
      .andWhere('transaction.metadata::text LIKE :pattern', { pattern: '%attachments%' })
      .getMany();

    const keys = new Set<string>();

    for (const transaction of transactions) {
      const metadata = (transaction.metadata as Record<string, unknown>) || {};
      const attachments = (metadata.attachments as Array<Record<string, string>>) || [];

      for (const attachment of attachments) {
        if (attachment.storageKey) {
          keys.add(attachment.storageKey);
        }
      }
    }

    return keys;
  }
}
