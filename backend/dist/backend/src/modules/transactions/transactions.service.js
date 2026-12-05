"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var TransactionsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionsService = exports.TRADING_CHANGE_SOURCE = exports.BULK_EDIT_CHANGE_SOURCE = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const typeorm_2 = require("typeorm");
const schedule_1 = require("@nestjs/schedule");
const date_fns_1 = require("date-fns");
const entities_1 = require("../../database/entities");
const auth_constants_1 = require("../../shared/constants/auth.constants");
const accounts_service_1 = require("../accounts/accounts.service");
const audit_service_1 = require("../audit/audit.service");
const entities_2 = require("../../database/entities");
const transaction_entity_1 = require("../../database/entities/transaction.entity");
const transaction_pattern_service_1 = require("./transaction-pattern.service");
const transaction_jobs_processor_1 = require("./transaction-jobs.processor");
const transaction_dto_1 = require("./dto/transaction.dto");
const storage_service_1 = require("../../common/storage/storage.service");
const document_processing_response_entity_1 = require("../../database/entities/document-processing-response.entity");
const transaction_collaboration_service_1 = require("./transaction-collaboration.service");
const balance_effects_1 = require("./balance-effects");
const date_window_1 = require("./date-window");
const line_items_1 = require("./line-items");
const snapshot_1 = require("../change-history/snapshot");
exports.BULK_EDIT_CHANGE_SOURCE = 'ai_bulk_edit';
exports.TRADING_CHANGE_SOURCE = 'trading';
let TransactionsService = TransactionsService_1 = class TransactionsService {
    constructor(transactionRepository, lineItemRepository, documentProcessingResponseRepository, auditLogRepository, changeSetRepository, accountsService, auditService, dataSource, storageService, collaborationService, patternService, transactionJobsQueue) {
        this.transactionRepository = transactionRepository;
        this.lineItemRepository = lineItemRepository;
        this.documentProcessingResponseRepository = documentProcessingResponseRepository;
        this.auditLogRepository = auditLogRepository;
        this.changeSetRepository = changeSetRepository;
        this.accountsService = accountsService;
        this.auditService = auditService;
        this.dataSource = dataSource;
        this.storageService = storageService;
        this.collaborationService = collaborationService;
        this.patternService = patternService;
        this.transactionJobsQueue = transactionJobsQueue;
        this.logger = new common_1.Logger(TransactionsService_1.name);
    }
    async create(userId, createDto) {
        if (createDto.idempotencyKey) {
            const existing = await this.transactionRepository
                .createQueryBuilder('transaction')
                .where('transaction.userId = :userId', { userId })
                .andWhere('transaction.metadata @> :idempotencyFilter::jsonb', {
                idempotencyFilter: JSON.stringify({ idempotencyKey: createDto.idempotencyKey }),
            })
                .getOne();
            if (existing) {
                return this.serializeTransactionView(existing);
            }
        }
        const createdIds = await this.dataSource.transaction(async (manager) => {
            const saved = await this.createCanonicalInManager(manager, userId, {
                ...createDto,
                source: entities_1.TransactionSource.MANUAL,
                contextSnapshot: {
                    ...(createDto.contextSnapshot || {}),
                    ...(createDto.idempotencyKey && { idempotencyKey: createDto.idempotencyKey }),
                },
            });
            return [saved.id];
        });
        const [created] = await this.loadTransactionsForSideEffects(userId, createdIds);
        await this.runPostCreateSideEffects(userId, [created]);
        return this.serializeTransactionView(created);
    }
    async createCanonicalInManager(manager, userId, input, accountCache) {
        const accountRepository = manager.getRepository(entities_1.Account);
        const tagRepository = manager.getRepository(entities_1.Tag);
        if (!Object.values(entities_1.TransactionType).includes(input.type)) {
            throw new common_1.BadRequestException(`Invalid transaction type: ${input.type}`);
        }
        if (!input.accountId) {
            throw new common_1.BadRequestException('accountId is required');
        }
        if (!input.description) {
            throw new common_1.BadRequestException('description is required');
        }
        if (!input.date) {
            throw new common_1.BadRequestException('date is required');
        }
        if (!input.lineItems?.length && (input.amount === undefined || input.amount === null)) {
            throw new common_1.BadRequestException('amount is required');
        }
        await (0, date_window_1.assertDatesEditable)(manager, userId, input.date);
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
            throw new common_1.BadRequestException('Account not found or access denied');
        }
        if (!account.isActive) {
            throw new common_1.BadRequestException(`Account "${account.name}" is archived and cannot receive new transactions. Restore it first.`);
        }
        const lineItems = input.lineItems?.length
            ? await (0, line_items_1.buildLineItems)(manager, userId, input.lineItems, input.amount ?? input.lineItems.reduce((sum, item) => sum + Number(item.amount), 0))
            : [];
        if (input.type === entities_1.TransactionType.TRANSFER && lineItems.length) {
            throw new common_1.BadRequestException('Transfer transactions cannot have line items');
        }
        await this.assertCategoriesExist(manager, userId, [
            input.categoryId,
            ...lineItems.map((item) => item.categoryId),
        ]);
        const totalAmount = lineItems.length
            ? lineItems.reduce((sum, item) => sum + Number(item.amount), 0)
            : input.amount;
        const invalidAmount = (0, balance_effects_1.amountError)(input.type, Number(totalAmount));
        if (invalidAmount)
            throw new common_1.BadRequestException(invalidAmount);
        const transferToAccountId = await this.resolveTransferTarget(manager, userId, input.type, account, input.transferToAccountId);
        const refundOf = await this.resolveRefundOf(manager, userId, input.type, Number(totalAmount), input.refundOfTransactionId);
        const transaction = manager.create(entities_1.Transaction, {
            name: input.name || '',
            amount: totalAmount,
            type: input.type,
            date: input.date,
            time: input.time ?? null,
            accountId: input.accountId,
            currency: input.currency || account.currency || 'USD',
            categoryId: input.categoryId || null,
            notes: input.notes,
            location: input.location,
            userId,
            createdByUserId: userId,
            sourceKind: input.source || entities_1.TransactionSource.MANUAL,
            sourceRef: input.sourceId || input.statementId || null,
            referenceNumber: input.referenceNumber || null,
            transferToAccountId,
            merchantName: input.merchantName ?? null,
            metadata: (0, transaction_entity_1.statementMeta)(input.description, {
                ...this.buildMetadataPatch(input, undefined, totalAmount, userId, input.type, input.currency || account.currency),
                ...(refundOf && { refundOf }),
            }),
        });
        const saved = await manager.save(transaction);
        if (input.tagIds?.length) {
            const tags = await tagRepository.find({
                where: [
                    { id: (0, typeorm_2.In)(input.tagIds), userId },
                    { id: (0, typeorm_2.In)(input.tagIds), userId: (0, typeorm_2.IsNull)() },
                ],
            });
            if (tags.length > 0) {
                const tagTagRepository = manager.getRepository(entities_1.TransactionTag);
                await tagTagRepository.save(tags.map((tag) => tagTagRepository.create({ transactionId: saved.id, tagId: tag.id })));
            }
        }
        if (lineItems.length) {
            const lineItemRows = lineItems.map((item, index) => manager.create(entities_1.TransactionLineItem, {
                transactionId: saved.id,
                categoryId: item.categoryId,
                description: item.description,
                amount: item.amount,
                ...(item.quantity && { quantity: String(item.quantity) }),
                sortOrder: index,
            }));
            await manager.save(lineItemRows);
        }
        await (0, balance_effects_1.applyBalanceEffects)(manager, saved, 1);
        return saved;
    }
    async createBatchFromIngestion(userId, inputs) {
        const createdIds = await this.dataSource.transaction(async (manager) => {
            const accountCache = new Map();
            const savedTransactions = [];
            for (const input of await this.unlockedOnly(manager, userId, inputs)) {
                const saved = await this.createCanonicalInManager(manager, userId, input, accountCache);
                savedTransactions.push(saved);
            }
            return savedTransactions.map((transaction) => transaction.id);
        });
        const created = await this.loadTransactionsForSideEffects(userId, createdIds);
        await this.runPostCreateSideEffects(userId, created);
        return Promise.all(created.map((transaction) => this.serializeTransactionView(transaction)));
    }
    async unlockedOnly(manager, userId, inputs) {
        const window = await (0, date_window_1.loadDateWindow)(manager, userId);
        return inputs.filter((input) => !(0, date_window_1.lockError)(window, input.date));
    }
    async removeStatementTransactions(userId, importLogId) {
        const removedTransactions = await this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const transactions = await transactionRepo.find({
                where: { userId, sourceRef: importLogId },
            });
            for (const transaction of transactions) {
                await (0, balance_effects_1.applyBalanceEffects)(manager, transaction, -1);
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
        await Promise.all(removedTransactions.map((transaction) => this.auditService.logTransactionChange(userId, entities_2.AuditAction.DELETE, transaction.id, null, null, `Deleted statement-linked transaction: ${transaction.description || 'Untitled'}`)));
        return removedTransactions.length;
    }
    async findAll(userId, filters) {
        const { MAX_LIMIT, DEFAULT_LIMIT } = auth_constants_1.TRANSACTION_CONSTANTS;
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
        if (filters?.startDate) {
            queryBuilder.andWhere('transaction.date >= :startDate', {
                startDate: new Date(filters.startDate),
            });
        }
        if (filters?.endDate) {
            queryBuilder.andWhere('transaction.date <= :endDate', { endDate: new Date(filters.endDate) });
        }
        if (filters?.tagId) {
            queryBuilder.andWhere('EXISTS (SELECT 1 FROM transaction_tags tt WHERE tt.transaction_id = transaction.id AND tt.tag_id IN (:...tagIds))', { tagIds: filters.tagId.split(',').filter(Boolean) });
        }
        if (filters?.type) {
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
            queryBuilder.andWhere('(transaction.accountId = :accountId OR transaction.transferToAccountId = :accountId)', { accountId: filters.accountId });
        }
        if (filters?.accountIds) {
            queryBuilder.andWhere('transaction.accountId IN (:...accountIds)', {
                accountIds: filters.accountIds.split(',').filter(Boolean),
            });
        }
        if (filters?.uncategorized === 'true' || filters?.uncategorized === true) {
            queryBuilder
                .andWhere('transaction.categoryId IS NULL')
                .andWhere('transaction.type != :transferType', { transferType: entities_1.TransactionType.TRANSFER })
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
                transferType: entities_1.TransactionType.TRANSFER,
            });
        }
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
            textMatch.push('EXISTS (SELECT 1 FROM transaction_tags tt JOIN tags tg ON tg.id = tt.tag_id WHERE tt.transaction_id = transaction.id AND tg.name ILIKE :search)', 'EXISTS (SELECT 1 FROM transaction_line_items li WHERE li.transaction_id = transaction.id AND li.description ILIKE :search)');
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
            .orderBy(`transaction.${sortField}`, sortOrder)
            .addOrderBy('transaction.time', sortOrder, 'NULLS LAST')
            .addOrderBy('transaction.createdAt', sortOrder)
            .addOrderBy('transaction.id', 'ASC');
        queryBuilder
            .take(Math.min(filters?.limit || DEFAULT_LIMIT, MAX_LIMIT))
            .skip(filters?.offset || 0);
        const transactions = await queryBuilder.getMany();
        const transactionIds = transactions.map((t) => t.id);
        const statementIds = transactions.map((t) => t.sourceRef).filter((id) => !!id);
        const auditLogsMap = await this.batchFetchAuditLogs(transactionIds);
        const documentSummariesMap = await this.batchFetchDocumentSummaries(statementIds);
        const views = await Promise.all(transactions.map((transaction) => this.serializeTransactionViewWithData(transaction, auditLogsMap.get(transaction.id) || [], documentSummariesMap.get(transaction.sourceRef ?? '') || null)));
        return this.withRefundLinks(userId, views);
    }
    async withRefundLinks(userId, views) {
        const ids = views.map((v) => v.id);
        const purchaseIds = [
            ...new Set(views.map((v) => v.metadata?.refundOf).filter(Boolean)),
        ];
        const [totals, purchases] = await Promise.all([
            ids.length
                ? this.transactionRepository
                    .createQueryBuilder('t')
                    .select("t.metadata->>'refundOf'", 'purchaseId')
                    .addSelect('SUM(-t.amount)', 'refunded')
                    .where('t.userId = :userId', { userId })
                    .andWhere('t.mergedIntoId IS NULL')
                    .andWhere("t.metadata->>'refundOf' IN (:...ids)", { ids })
                    .groupBy("t.metadata->>'refundOf'")
                    .getRawMany()
                : [],
            purchaseIds.length
                ? this.transactionRepository.find({
                    where: { id: (0, typeorm_2.In)(purchaseIds), userId },
                    select: ['id', 'name'],
                })
                : [],
        ]);
        const refundedOf = new Map(totals.map((r) => [r.purchaseId, Number(r.refunded)]));
        const purchaseOf = new Map(purchases.map((p) => [p.id, p]));
        return views.map((v) => {
            const purchase = purchaseOf.get(v.metadata?.refundOf);
            return {
                ...v,
                refundedAmount: refundedOf.get(v.id) ?? 0,
                refundOf: purchase ? { id: purchase.id, description: purchase.name } : null,
            };
        });
    }
    async batchFetchAuditLogs(transactionIds) {
        if (transactionIds.length === 0) {
            return new Map();
        }
        const auditLogs = await this.auditLogRepository
            .createQueryBuilder('audit')
            .where('audit.entityKind = :entityKind', { entityKind: 'transaction' })
            .andWhere('audit.entityId IN (:...transactionIds)', { transactionIds })
            .orderBy('audit.createdAt', 'DESC')
            .getMany();
        const map = new Map();
        for (const log of auditLogs) {
            const existing = map.get(log.entityId) || [];
            existing.push(log);
            map.set(log.entityId, existing);
        }
        const { AUDIT_LOG_LIMIT } = auth_constants_1.TRANSACTION_CONSTANTS;
        for (const [id, logs] of map) {
            map.set(id, logs.slice(0, AUDIT_LOG_LIMIT));
        }
        return map;
    }
    async batchFetchDocumentSummaries(statementIds) {
        if (statementIds.length === 0) {
            return new Map();
        }
        const responses = await this.documentProcessingResponseRepository
            .createQueryBuilder('response')
            .where('response.requestId IN (:...statementIds)', { statementIds })
            .orderBy('response.createdAt', 'DESC')
            .getMany();
        const latestResponses = new Map();
        for (const response of responses) {
            if (response.requestId && !latestResponses.has(response.requestId)) {
                latestResponses.set(response.requestId, response);
            }
        }
        return latestResponses;
    }
    async findOne(id, userId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id, userId },
            relations: [
                'account',
                'category',
                'tagLinks',
                'tagLinks.tag',
                'lineItems',
                'lineItems.category',
                'ledgerEntry',
                'ledgerEntry.paidByMember',
                'ledgerEntry.paidByMember.user',
                'ledgerEntry.splits',
                'ledgerEntry.splits.member',
                'ledgerEntry.splits.member.user',
            ],
        });
        if (!transaction)
            throw new common_1.NotFoundException('Transaction not found');
        const auditLogsMap = await this.batchFetchAuditLogs([id]);
        const view = await this.serializeTransactionViewWithData(transaction, auditLogsMap.get(transaction.id) || [], null);
        const [linked] = await this.withRefundLinks(userId, [view]);
        return linked;
    }
    async getTransactionSource(id, userId) {
        const transaction = await this.transactionRepository.findOne({ where: { id, userId } });
        if (!transaction)
            throw new common_1.NotFoundException('Transaction not found');
        if (!transaction.sourceKind || transaction.sourceKind === entities_1.TransactionSource.MANUAL) {
            return {
                source: entities_1.TransactionSource.MANUAL,
                sourceId: null,
                navigationUrl: null,
            };
        }
        const navigationMap = {
            [entities_1.TransactionSource.IMPORT_FILE]: `/import/${transaction.sourceRef}`,
            [entities_1.TransactionSource.IMPORT_DOCUMENT]: `/import/${transaction.sourceRef}`,
            [entities_1.TransactionSource.RECURRING]: `/recurring/${transaction.sourceRef}`,
        };
        return {
            source: transaction.sourceKind,
            sourceId: transaction.sourceRef,
            navigationUrl: navigationMap[transaction.sourceKind] || null,
        };
    }
    async update(id, userId, updateDto, { lean = false } = {}) {
        return await this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const accountRepo = manager.getRepository(entities_1.Account);
            const lockedRow = await transactionRepo.findOne({
                where: { id, userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!lockedRow) {
                throw new common_1.NotFoundException('Transaction not found');
            }
            const transaction = (await transactionRepo.findOne({
                where: { id: lockedRow.id },
                relations: ['account', 'category', 'tagLinks', 'tagLinks.tag'],
            }));
            this.assertVersionCompatibility(transaction, updateDto.version);
            await (0, date_window_1.assertDatesEditable)(manager, userId, transaction.date, ...(updateDto.date ? [updateDto.date] : []));
            if (updateDto.type !== undefined &&
                !Object.values(entities_1.TransactionType).includes(updateDto.type)) {
                throw new common_1.BadRequestException(`Invalid transaction type: ${updateDto.type}`);
            }
            const newType = updateDto.type !== undefined ? updateDto.type : transaction.type;
            const lineItemsPatch = updateDto.lineItems === undefined
                ? undefined
                : await (0, line_items_1.buildLineItems)(manager, userId, updateDto.lineItems, updateDto.amount ??
                    updateDto.lineItems.reduce((sum, item) => sum + Number(item.amount), 0));
            if (newType === entities_1.TransactionType.TRANSFER && lineItemsPatch?.length) {
                throw new common_1.BadRequestException('Transfer transactions cannot have line items');
            }
            await this.assertCategoriesExist(manager, userId, [
                updateDto.categoryId,
                ...(lineItemsPatch?.map((item) => item.categoryId) || []),
            ]);
            const oldValues = this.serializeTransaction(transaction);
            const newAmount = lineItemsPatch?.length
                ? lineItemsPatch.reduce((sum, item) => sum + Number(item.amount), 0)
                : updateDto.amount !== undefined
                    ? updateDto.amount
                    : transaction.amount;
            const invalidAmount = (0, balance_effects_1.amountError)(newType, Number(newAmount));
            if (invalidAmount)
                throw new common_1.BadRequestException(invalidAmount);
            const newAccountId = updateDto.accountId !== undefined ? updateDto.accountId : transaction.accountId;
            const newAccount = newAccountId === transaction.accountId
                ? transaction.account
                : await accountRepo.findOne({ where: { id: newAccountId, userId } });
            if (!newAccount) {
                throw new common_1.BadRequestException('Account not found or access denied');
            }
            if (newAccountId !== transaction.accountId && !newAccount.isActive) {
                throw new common_1.BadRequestException(`Account "${newAccount.name}" is archived and cannot receive transactions. Restore it first.`);
            }
            const newTransferToAccountId = await this.resolveTransferTarget(manager, userId, newType, newAccount, updateDto.transferToAccountId !== undefined
                ? updateDto.transferToAccountId
                : transaction.transferToAccountId);
            const currentRefundOf = transaction.metadata?.refundOf ?? null;
            const refundOf = updateDto.refundOfTransactionId !== undefined &&
                updateDto.refundOfTransactionId !== currentRefundOf
                ? await this.resolveRefundOf(manager, userId, newType, Number(newAmount), updateDto.refundOfTransactionId)
                : newType === entities_1.TransactionType.EXPENSE && Number(newAmount) < 0
                    ? (updateDto.refundOfTransactionId ?? currentRefundOf)
                    : null;
            await (0, balance_effects_1.applyBalanceEffects)(manager, transaction, -1);
            await (0, balance_effects_1.applyBalanceEffects)(manager, {
                type: newType,
                amount: newAmount,
                accountId: newAccountId,
                transferToAccountId: newTransferToAccountId,
            }, 1);
            const { version: _unusedVersion, sourceType, sourceId, tagIds, lineItems: _rawLineItems, amount: _amountFromDto, description: statementText, ...transactionPatch } = updateDto;
            Object.assign(transaction, {
                ...transactionPatch,
                amount: newAmount,
                transferToAccountId: newTransferToAccountId,
                account: newAccount,
                category: undefined,
                ...(sourceType !== undefined && { sourceKind: sourceType }),
                ...(sourceId !== undefined && { sourceRef: sourceId }),
                updatedByUserId: userId,
                metadata: (() => {
                    const { refundOf: _previous, ...metadata } = this.buildMetadataPatch(updateDto, transaction.metadata || {}, newAmount, userId, newType, updateDto.currency ?? transaction.currency);
                    return refundOf ? { ...metadata, refundOf } : metadata;
                })(),
            });
            if (statementText !== undefined)
                transaction.description = statementText;
            const updated = await transactionRepo.save(transaction);
            if (lineItemsPatch !== undefined) {
                const lineItemRepo = manager.getRepository(entities_1.TransactionLineItem);
                await lineItemRepo.delete({ transactionId: id });
                if (lineItemsPatch.length) {
                    const newLineItems = lineItemsPatch.map((item, index) => lineItemRepo.create({
                        transactionId: id,
                        categoryId: item.categoryId || null,
                        description: item.description,
                        amount: item.amount,
                        ...(item.quantity && { quantity: String(item.quantity) }),
                        sortOrder: index,
                    }));
                    await lineItemRepo.save(newLineItems);
                }
            }
            if (tagIds !== undefined) {
                const tagLinkRepo = manager.getRepository(entities_1.TransactionTag);
                const currentTagIds = new Set((transaction.tagLinks || []).map((link) => link.tagId));
                const nextTagIds = new Set(tagIds);
                const toRemove = [...currentTagIds].filter((tagId) => !nextTagIds.has(tagId));
                const toAdd = [...nextTagIds].filter((tagId) => !currentTagIds.has(tagId));
                if (toRemove.length > 0) {
                    await tagLinkRepo.delete({ transactionId: id, tagId: (0, typeorm_2.In)(toRemove) });
                }
                if (toAdd.length > 0) {
                    const validTags = await manager.getRepository(entities_1.Tag).find({
                        where: [
                            { id: (0, typeorm_2.In)(toAdd), userId },
                            { id: (0, typeorm_2.In)(toAdd), userId: (0, typeorm_2.IsNull)() },
                        ],
                    });
                    await tagLinkRepo.save(validTags.map((tag) => tagLinkRepo.create({ transactionId: id, tagId: tag.id })));
                }
            }
            const newValues = this.serializeTransaction(updated);
            try {
                await this.transactionJobsQueue.add('audit-log', {
                    userId,
                    action: entities_2.AuditAction.UPDATE,
                    transactionId: updated.id,
                    oldValues,
                    newValues,
                    description: `Updated transaction: ${updated.description || 'Untitled'}`,
                }, {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 2000,
                    },
                });
            }
            catch (error) {
                this.logger.error(`Failed to queue audit-log job for transaction ${updated.id}`, error instanceof Error ? error.stack : String(error));
            }
            return lean ? updated : this.findOne(updated.id, userId);
        });
    }
    async remove(id, userId) {
        return this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const lockedRow = await transactionRepo.findOne({
                where: { id, userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!lockedRow) {
                throw new common_1.NotFoundException('Transaction not found');
            }
            const transaction = (await transactionRepo.findOne({
                where: { id: lockedRow.id },
                relations: ['account', 'category', 'tagLinks', 'tagLinks.tag'],
            }));
            await (0, date_window_1.assertDatesEditable)(manager, userId, transaction.date);
            const oldValues = this.serializeTransaction(transaction);
            await (0, balance_effects_1.applyBalanceEffects)(manager, transaction, -1);
            await transactionRepo.softDelete(id);
            const deleted = transaction;
            await this.auditService.logTransactionChange(userId, entities_2.AuditAction.DELETE, deleted.id, oldValues, null, `Deleted transaction: ${transaction.description || 'Untitled'}`);
            return this.serializeTransactionView(deleted);
        });
    }
    async restore(id, userId) {
        return this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const row = await transactionRepo.findOne({
                where: { id, userId },
                withDeleted: true,
                lock: { mode: 'pessimistic_write' },
            });
            if (!row)
                throw new common_1.NotFoundException('Transaction not found');
            if (!row.deletedAt)
                return;
            await (0, date_window_1.assertDatesEditable)(manager, userId, row.date);
            await transactionRepo.restore(id);
            await (0, balance_effects_1.applyBalanceEffects)(manager, row, 1);
            await this.auditService.logTransactionChange(userId, entities_2.AuditAction.CREATE, id, null, null, `Restored transaction: ${row.description || 'Untitled'}`);
        });
    }
    async bulkRemove(userId, ids) {
        const uniqueIds = [...new Set(ids)];
        const results = [];
        const errors = [];
        for (const id of uniqueIds) {
            try {
                const result = await this.remove(id, userId);
                results.push(result);
            }
            catch (error) {
                errors.push({ id, error: error.message });
            }
        }
        return {
            deletedCount: results.length,
            ids: results.map((result) => result.id),
            errors: errors.length > 0 ? errors : undefined,
        };
    }
    async bulkApply(userId, { updates = [], deleteIds = [], label = 'AI bulk edit', }) {
        const updatedIds = [];
        const errors = [];
        const changes = [];
        const before = new Map((updates.length
            ? await this.transactionRepository.find({
                where: { userId, id: (0, typeorm_2.In)(updates.map((u) => u.id)) },
                select: [
                    'id',
                    'name',
                    'metadata',
                    'notes',
                    'categoryId',
                    'date',
                    'amount',
                    'type',
                    'accountId',
                    'transferToAccountId',
                    'merchantName',
                ],
            })
            : []).map((t) => [
            t.id,
            {
                name: t.name,
                description: t.description,
                notes: t.notes,
                categoryId: t.categoryId,
                date: typeof t.date === 'string'
                    ? t.date.slice(0, 10)
                    : (0, date_fns_1.format)(t.date, 'yyyy-MM-dd'),
                amount: Number(t.amount),
                type: t.type,
                accountId: t.accountId,
                transferToAccountId: t.transferToAccountId,
                merchantName: t.merchantName,
            },
        ]));
        for (const { id, ...patch } of updates) {
            try {
                await this.update(id, userId, patch, { lean: true });
                updatedIds.push(id);
                changes.push({ entity: 'transaction', id, action: 'update', before: before.get(id) });
            }
            catch (error) {
                errors.push({ id, error: error.message });
            }
        }
        const deleted = deleteIds.length
            ? await this.bulkRemove(userId, deleteIds)
            : { deletedCount: 0, ids: [], errors: undefined };
        for (const id of deleted.ids)
            changes.push({ entity: 'transaction', id, action: 'delete' });
        const changeSet = changes.length
            ? await this.changeSetRepository.save(this.changeSetRepository.create({
                userId,
                source: exports.BULK_EDIT_CHANGE_SOURCE,
                label: label.slice(0, 255),
                changes,
                summary: { updated: updatedIds.length, deleted: deleted.deletedCount },
            }))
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
    async settleTrades(userId, { transactionIds, tradingAccountId, bookProfitLoss = false, }) {
        const trading = await this.dataSource
            .getRepository(entities_1.Account)
            .findOne({ where: { id: tradingAccountId, userId }, select: ['id', 'name'] });
        if (!trading)
            throw new common_1.NotFoundException('Trading account not found');
        const rows = await this.transactionRepository.find({
            where: { userId, id: (0, typeorm_2.In)(transactionIds), mergedIntoId: (0, typeorm_2.IsNull)() },
            select: ['id', 'type', 'amount', 'date', 'accountId', 'transferToAccountId', 'categoryId'],
        });
        const invalid = rows.find((t) => t.type === entities_1.TransactionType.TRANSFER || t.accountId === tradingAccountId);
        if (rows.length !== new Set(transactionIds).size || invalid) {
            throw new common_1.BadRequestException('Select only income/expense rows of your other accounts (not transfers, not the trading account itself)');
        }
        const changes = [];
        let net = 0;
        for (const t of rows) {
            const amount = Math.abs(Number(t.amount));
            const inflow = t.type === entities_1.TransactionType.INCOME || Number(t.amount) < 0;
            net += inflow ? amount : -amount;
            await this.update(t.id, userId, {
                type: entities_1.TransactionType.TRANSFER,
                amount,
                accountId: inflow ? tradingAccountId : t.accountId,
                transferToAccountId: inflow ? t.accountId : tradingAccountId,
                categoryId: null,
            });
            changes.push({
                entity: 'transaction',
                id: t.id,
                action: 'update',
                before: { ...(0, snapshot_1.transactionSnapshot)(t), categoryId: t.categoryId },
            });
        }
        net = Math.round(net * 100) / 100;
        if (bookProfitLoss && net !== 0) {
            const lastDate = rows.map((t) => new Date(t.date)).sort((a, b) => +b - +a)[0];
            const [row] = await this.createBatchFromIngestion(userId, [
                {
                    accountId: tradingAccountId,
                    type: net > 0 ? entities_1.TransactionType.INCOME : entities_1.TransactionType.EXPENSE,
                    amount: Math.abs(net),
                    date: lastDate,
                    description: net > 0 ? 'Trading profit' : 'Trading loss',
                    notes: `Net of ${rows.length} trading transfers`,
                    source: entities_1.TransactionSource.MANUAL,
                },
            ]);
            changes.push({ entity: 'transaction', id: row.id, action: 'create' });
        }
        const changeSet = await this.changeSetRepository.save(this.changeSetRepository.create({
            userId,
            source: exports.TRADING_CHANGE_SOURCE,
            label: `Trading via ${trading.name}`.slice(0, 255),
            changes,
            summary: { updated: rows.length, created: changes.length - rows.length },
        }));
        return {
            converted: rows.length,
            profitLoss: net,
            booked: bookProfitLoss && net !== 0,
            changeSetId: changeSet.id,
        };
    }
    async addAttachments(id, userId, files) {
        const transaction = await this.transactionRepository.findOne({
            where: { id, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const storedFiles = await Promise.all(files.map((file) => this.storageService.storeUploadedFile(file, { folder: 'transactions' })));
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
        await this.auditService.logTransactionChange(userId, entities_2.AuditAction.UPDATE, transaction.id, null, { attachmentsAdded: nextAttachments.length }, `Added ${storedFiles.length} attachment(s) to transaction: ${transaction.description}`);
        return this.findOne(transaction.id, userId);
    }
    async getAttachments(id, userId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const attachments = this.extractAttachments(transaction.metadata);
        return attachments;
    }
    async getAttachment(id, fileId, userId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const attachments = this.extractAttachments(transaction.metadata);
        const attachment = attachments.find((a) => a.id === fileId || a.storageKey === fileId);
        if (!attachment) {
            throw new common_1.NotFoundException('Attachment not found');
        }
        return attachment;
    }
    async getAttachmentUrl(id, fileId, userId) {
        const attachment = await this.getAttachment(id, fileId, userId);
        const url = await this.storageService.getFileUrl(attachment.storageKey, 3600);
        return {
            ...attachment,
            url,
        };
    }
    async deleteAttachment(id, fileId, userId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const attachments = this.extractAttachments(transaction.metadata);
        const attachmentIndex = attachments.findIndex((a) => a.id === fileId || a.storageKey === fileId);
        if (attachmentIndex === -1) {
            throw new common_1.NotFoundException('Attachment not found');
        }
        const [removedAttachment] = attachments.splice(attachmentIndex, 1);
        try {
            await this.storageService.deleteFile(removedAttachment.storageKey);
        }
        catch (error) {
            common_1.Logger.warn(`Failed to delete file from storage: ${removedAttachment.storageKey}`);
        }
        transaction.attachments = attachments.map((a) => a.storageKey);
        transaction.metadata = {
            ...(transaction.metadata || {}),
            attachments,
        };
        await this.transactionRepository.save(transaction);
        await this.auditService.logTransactionChange(userId, entities_2.AuditAction.UPDATE, transaction.id, null, { attachmentDeleted: removedAttachment.fileName }, `Deleted attachment: ${removedAttachment.fileName} from transaction: ${transaction.description}`);
        return { success: true, deleted: removedAttachment };
    }
    extractAttachments(metadata) {
        if (!metadata || !metadata.attachments) {
            return [];
        }
        return metadata.attachments;
    }
    async getStats(userId, startDate, endDate) {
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
            if (row.type === entities_1.TransactionType.INCOME) {
                income = amount;
            }
            else if (row.type === entities_1.TransactionType.EXPENSE) {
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
    async recordSettlement(id, userId, settlementDto) {
        return this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const lockedRow = await transactionRepo.findOne({
                where: { id, userId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!lockedRow) {
                throw new common_1.NotFoundException('Transaction not found');
            }
            const transaction = (await transactionRepo.findOne({
                where: { id: lockedRow.id },
                relations: ['account', 'category', 'tagLinks'],
            }));
            const oldValues = this.serializeTransaction(transaction);
            const metadata = transaction.metadata || {};
            const scope = metadata.scope || this.deriveScope(transaction);
            transaction.metadata = {
                ...(metadata || {}),
                collaboration: this.collaborationService.appendSettlementRecord(metadata.collaboration, {
                    ...settlementDto,
                    recordedAt: settlementDto.recordedAt || new Date().toISOString(),
                    recordedByUserId: userId,
                }, {
                    amount: Number(transaction.amount),
                    scope,
                    ownerUserId: transaction.userId,
                    currency: transaction.currency,
                }),
            };
            const saved = await transactionRepo.save(transaction);
            const serialized = this.serializeTransaction(saved);
            await this.auditService.logTransactionChange(userId, entities_2.AuditAction.UPDATE, saved.id, oldValues, serialized, `Recorded settlement for transaction: ${saved.description || 'Untitled'}`);
            return this.findOne(saved.id, userId);
        });
    }
    async mergeTransactions(userId, primaryTransactionId, duplicateTransactionIds) {
        return await this.dataSource.transaction(async (manager) => {
            const transactionRepo = manager.getRepository(entities_1.Transaction);
            const primaryTransaction = await transactionRepo.findOne({
                where: { id: primaryTransactionId, userId },
            });
            if (!primaryTransaction) {
                throw new common_1.NotFoundException('Primary transaction not found');
            }
            if (primaryTransaction.mergedIntoId) {
                throw new common_1.BadRequestException('Cannot merge into an already merged transaction');
            }
            const duplicateTransactions = await transactionRepo.find({
                where: {
                    id: (0, typeorm_2.In)(duplicateTransactionIds),
                    userId,
                },
            });
            if (duplicateTransactions.length !== duplicateTransactionIds.length) {
                throw new common_1.BadRequestException('Some duplicate transactions not found or do not belong to user');
            }
            const alreadyMerged = duplicateTransactions.find((t) => t.mergedIntoId !== null);
            if (alreadyMerged) {
                throw new common_1.BadRequestException('Cannot merge already merged transactions');
            }
            const now = new Date();
            for (const duplicate of duplicateTransactions) {
                duplicate.mergedIntoId = primaryTransactionId;
                duplicate.mergedAt = now;
                await (0, balance_effects_1.applyBalanceEffects)(manager, duplicate, -1);
            }
            await transactionRepo.save(duplicateTransactions);
            const auditLogs = duplicateTransactions.map((duplicate) => ({
                userId,
                action: entities_2.AuditAction.UPDATE,
                transactionId: duplicate.id,
                oldValues: this.serializeTransaction(duplicate),
                newValues: {
                    ...this.serializeTransaction(duplicate),
                    mergedIntoId: primaryTransactionId,
                },
                description: `Merged transaction into ${primaryTransaction.description || primaryTransactionId}`,
            }));
            await this.transactionJobsQueue.add('batch-audit-log', { logs: auditLogs }, {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000,
                },
            });
            return {
                ...primaryTransaction,
                mergedCount: duplicateTransactionIds.length,
                mergedTransactionIds: duplicateTransactionIds,
            };
        });
    }
    async unmergeTransaction(userId, transactionId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        if (!transaction.mergedIntoId) {
            throw new common_1.BadRequestException('Transaction is not merged');
        }
        const daysSinceMerge = Math.floor((Date.now() - transaction.mergedAt.getTime()) / (1000 * 60 * 60 * 24));
        if (daysSinceMerge > 30) {
            throw new common_1.BadRequestException('Cannot unmerge transaction older than 30 days');
        }
        transaction.mergedIntoId = undefined;
        transaction.mergedAt = undefined;
        await (0, balance_effects_1.applyBalanceEffects)(this.dataSource.manager, transaction, 1);
        const restored = await this.transactionRepository.save(transaction);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.UPDATE,
            entityKind: 'transaction',
            entityId: restored.id,
            metadata: { description: `Unmerged transaction: ${transaction.description || 'Untitled'}` },
        });
        return restored;
    }
    async markAsNotDuplicate(userId, transactionId, comparedWithId) {
        const transaction = await this.transactionRepository.findOne({
            where: { id: transactionId, userId },
        });
        if (!transaction) {
            throw new common_1.NotFoundException('Transaction not found');
        }
        const comparedWith = await this.transactionRepository.findOne({
            where: { id: comparedWithId, userId },
        });
        if (!comparedWith) {
            throw new common_1.NotFoundException('Compared transaction not found');
        }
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
    async getMergedTransactions(userId, primaryTransactionId) {
        const mergedTransactions = await this.transactionRepository.find({
            where: {
                userId,
                mergedIntoId: primaryTransactionId,
            },
            relations: ['account', 'category'],
        });
        return Promise.all(mergedTransactions.map((transaction) => this.serializeTransactionView(transaction)));
    }
    async resolveTransferTarget(manager, userId, type, from, transferToAccountId) {
        if (type !== entities_1.TransactionType.TRANSFER)
            return null;
        if (!transferToAccountId) {
            throw new common_1.BadRequestException('A transfer needs the account the money goes to');
        }
        if (transferToAccountId === from.id) {
            throw new common_1.BadRequestException('A transfer must go to a different account');
        }
        const to = await manager.getRepository(entities_1.Account).findOne({
            where: { id: transferToAccountId, userId },
        });
        if (!to)
            throw new common_1.BadRequestException('Transfer account not found or access denied');
        if (!to.isActive) {
            throw new common_1.BadRequestException(`Account "${to.name}" is archived and cannot receive transfers. Restore it first.`);
        }
        if (to.currency !== from.currency) {
            throw new common_1.BadRequestException('Transfers between accounts in different currencies are not supported yet');
        }
        return to.id;
    }
    async resolveRefundOf(manager, userId, type, amount, purchaseId) {
        if (!purchaseId)
            return null;
        if (type !== entities_1.TransactionType.EXPENSE || amount >= 0) {
            throw new common_1.BadRequestException('Only a refund (a negative expense) can be linked to a purchase');
        }
        const purchase = await manager.getRepository(entities_1.Transaction).findOne({
            where: { id: purchaseId, userId },
            select: ['id', 'type', 'amount'],
        });
        if (!purchase || purchase.type !== entities_1.TransactionType.EXPENSE || Number(purchase.amount) <= 0) {
            throw new common_1.BadRequestException('The linked purchase must be one of your expenses');
        }
        return purchase.id;
    }
    async assertCategoriesExist(manager, userId, categoryIds) {
        const uniqueIds = [...new Set(categoryIds.filter((id) => !!id))];
        if (!uniqueIds.length) {
            return;
        }
        const categoryRepo = manager.getRepository(entities_1.Category);
        const found = await categoryRepo.find({
            where: [
                { id: (0, typeorm_2.In)(uniqueIds), userId },
                { id: (0, typeorm_2.In)(uniqueIds), userId: (0, typeorm_2.IsNull)() },
            ],
        });
        if (found.length !== uniqueIds.length) {
            const foundIds = new Set(found.map((c) => c.id));
            const missing = uniqueIds.filter((id) => !foundIds.has(id));
            throw new common_1.BadRequestException(`Invalid or inaccessible category ID(s): ${missing.join(', ')}`);
        }
    }
    buildMetadataPatch(dto, current = {}, amount, ownerUserId, transactionType, currency) {
        const metadataPatch = { ...(dto.contextSnapshot || {}) };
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
        if (dto.scope !== undefined)
            nextMetadata.scope = dto.scope;
        if (dto.status !== undefined)
            nextMetadata.status = dto.status;
        if (dto.reviewRequired !== undefined)
            nextMetadata.reviewRequired = dto.reviewRequired;
        if (dto.reviewNotes !== undefined)
            nextMetadata.reviewNotes = dto.reviewNotes;
        if (metadataPatch.collaboration !== undefined || current?.collaboration) {
            const scope = (dto.scope || current?.scope || this.mapTypeToScope(transactionType));
            delete nextMetadata.collaboration;
            if (scope && ownerUserId && amount !== undefined) {
                nextMetadata.collaboration = this.collaborationService.normalizeCollaboration((metadataPatch.collaboration || current?.collaboration), {
                    amount,
                    scope,
                    ownerUserId,
                    currency,
                });
            }
        }
        return nextMetadata;
    }
    assertVersionCompatibility(transaction, expectedVersion) {
        if (expectedVersion === undefined || expectedVersion === null) {
            return;
        }
        if (transaction.version !== expectedVersion) {
            throw new common_1.ConflictException({
                message: 'Transaction has been updated since you last loaded it.',
                code: 'TRANSACTION_VERSION_CONFLICT',
                currentVersion: transaction.version,
                expectedVersion,
            });
        }
    }
    async loadTransactionsForSideEffects(userId, ids) {
        const uniqueIds = [...new Set(ids)];
        const transactions = await this.transactionRepository.find({
            where: {
                id: (0, typeorm_2.In)(uniqueIds),
                userId,
            },
            relations: [
                'account',
                'category',
                'tagLinks',
                'tagLinks.tag',
                'lineItems',
                'lineItems.category',
            ],
        });
        const byId = new Map(transactions.map((transaction) => [transaction.id, transaction]));
        return uniqueIds.map((id) => {
            const transaction = byId.get(id);
            if (!transaction) {
                throw new common_1.NotFoundException(`Transaction ${id} not found after creation`);
            }
            return transaction;
        });
    }
    async runPostCreateSideEffects(userId, transactions, queuePatterns = true) {
        for (const transaction of transactions) {
            try {
                await this.auditService.logTransactionChange(userId, entities_2.AuditAction.CREATE, transaction.id, null, this.serializeTransaction(transaction), `Created transaction: ${transaction.description || 'Untitled'}`);
            }
            catch (error) {
                this.logger.error(`Audit log write failed for transaction ${transaction.id}`, error instanceof Error ? error.stack : String(error));
            }
            if (queuePatterns) {
                try {
                    await this.transactionJobsQueue.add('pattern-learning', { transactionId: transaction.id }, {
                        attempts: 1,
                        removeOnComplete: true,
                        removeOnFail: true,
                    });
                }
                catch (error) {
                    this.logger.error(`Failed to queue pattern-learning job for transaction ${transaction.id}`, error instanceof Error ? error.stack : String(error));
                }
            }
        }
    }
    async serializeTransactionView(transaction) {
        const metadata = transaction.metadata || {};
        const documentSummary = await this.getDocumentSummary(transaction);
        const scope = metadata.scope || this.deriveScope(transaction);
        const collaboration = metadata.collaboration
            ? this.collaborationService.normalizeCollaboration(metadata.collaboration, {
                amount: Number(transaction.amount),
                scope,
                ownerUserId: transaction.userId,
                currency: transaction.currency,
            })
            : null;
        const { AUDIT_LOG_LIMIT } = auth_constants_1.TRANSACTION_CONSTANTS;
        const activity = await this.auditLogRepository.find({
            where: { entityKind: 'transaction', entityId: transaction.id },
            order: { createdAt: 'DESC' },
            take: AUDIT_LOG_LIMIT,
        });
        return {
            ...transaction,
            direction: transaction.type,
            scope,
            status: metadata.status || transaction_dto_1.TransactionStatus.CONFIRMED,
            reviewRequired: metadata.reviewRequired ??
                metadata.status === transaction_dto_1.TransactionStatus.PENDING_REVIEW,
            reviewNotes: metadata.reviewNotes || null,
            statementVerification: metadata.statementVerification ?? null,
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
                description: entry.metadata?.description || null,
                createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
                changes: {
                    oldValues: entry.oldValue || null,
                    newValues: entry.newValue || null,
                },
            })),
        };
    }
    buildPaidBy(transaction) {
        const entry = transaction.ledgerEntry;
        if (entry?.paidByMember) {
            const payer = entry.paidByMember;
            return {
                kind: 'participant',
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
                kind: 'account',
                id: transaction.account.id,
                name: transaction.account.name,
                iconKey: transaction.account.icon || transaction.account.type,
            };
        }
        return null;
    }
    deriveScope(transaction) {
        if (transaction.ledgerEntryId)
            return transaction_dto_1.TransactionScope.GROUP;
        return transaction_dto_1.TransactionScope.PERSONAL;
    }
    mapTypeToScope(type) {
        if (type === 'lend')
            return transaction_dto_1.TransactionScope.LEND;
        if (type === 'borrow')
            return transaction_dto_1.TransactionScope.BORROW;
        return undefined;
    }
    async getDocumentSummary(transaction) {
        if (!transaction.sourceRef) {
            return (transaction.metadata?.documentSummary || null);
        }
        const response = await this.documentProcessingResponseRepository.findOne({
            where: { requestId: transaction.sourceRef },
            order: { createdAt: 'DESC' },
        });
        const extractedData = response?.userEditedData || response?.extractedData;
        if (!extractedData) {
            return (transaction.metadata?.documentSummary || null);
        }
        const extracted = extractedData;
        return {
            merchantName: extracted.merchantName || extracted.vendorName || null,
            invoiceNumber: extracted.invoiceNumber || extracted.receiptNumber || null,
            documentDate: extracted.date || null,
            subtotal: extracted.subtotal || null,
            tax: extracted.tax || null,
            tip: extracted.tip || null,
            discount: extracted.discount || null,
            total: extracted.total || extracted.amount || transaction.amount,
            currency: extracted.currency || transaction.currency,
            lineItems: extracted.items || [],
            provider: response?.provider || null,
            confidence: response?.confidence || null,
            requestId: transaction.sourceRef,
            responseId: response?.id || null,
        };
    }
    async serializeTransactionViewWithData(transaction, activity, documentSummary) {
        const metadata = transaction.metadata || {};
        const scope = metadata.scope || this.deriveScope(transaction);
        const resolvedDocumentSummary = documentSummary
            ? this.buildDocumentSummaryFromResponse(transaction, documentSummary)
            : metadata.documentSummary || null;
        const collaboration = metadata.collaboration
            ? this.collaborationService.normalizeCollaboration(metadata.collaboration, {
                amount: Number(transaction.amount),
                scope,
                ownerUserId: transaction.userId,
                currency: transaction.currency,
            })
            : null;
        return {
            ...transaction,
            direction: transaction.type,
            scope,
            status: metadata.status || transaction_dto_1.TransactionStatus.CONFIRMED,
            reviewRequired: metadata.reviewRequired ??
                metadata.status === transaction_dto_1.TransactionStatus.PENDING_REVIEW,
            reviewNotes: metadata.reviewNotes || null,
            statementVerification: metadata.statementVerification ?? null,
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
                description: entry.metadata?.description || null,
                createdAt: entry.createdAt?.toISOString?.() || String(entry.createdAt),
                changes: {
                    oldValues: entry.oldValue || null,
                    newValues: entry.newValue || null,
                },
            })),
        };
    }
    buildDocumentSummaryFromResponse(transaction, response) {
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
    mapTagLinks(transaction) {
        return (transaction.tagLinks || []).map((link) => ({
            id: link.tagId,
            name: link.tag?.name,
        }));
    }
    serializeTransaction(transaction) {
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
            status: transaction.metadata?.status || transaction_dto_1.TransactionStatus.CONFIRMED,
            scope: transaction.metadata?.scope || this.deriveScope(transaction),
            version: transaction.version,
        };
    }
    async cleanupOrphanedStorageFiles() {
        this.logger.log('Starting orphaned storage files cleanup...');
        try {
            const referencedKeys = await this.getAllReferencedStorageKeys();
            const storedFiles = (await this.storageService.listFiles?.('transactions')) || [];
            const orphanedFiles = storedFiles.filter((file) => !referencedKeys.has(file));
            if (orphanedFiles.length === 0) {
                this.logger.log('No orphaned storage files found');
                return;
            }
            this.logger.log(`Found ${orphanedFiles.length} orphaned storage files, deleting...`);
            let deletedCount = 0;
            for (const file of orphanedFiles) {
                try {
                    await this.storageService.deleteFile(file);
                    deletedCount++;
                }
                catch (error) {
                    this.logger.warn(`Failed to delete orphaned file ${file}: ${error instanceof Error ? error.message : String(error)}`);
                }
            }
            this.logger.log(`Successfully deleted ${deletedCount} orphaned storage files`);
        }
        catch (error) {
            this.logger.error('Failed to cleanup orphaned storage files', error instanceof Error ? error.stack : String(error));
        }
    }
    async getAllReferencedStorageKeys() {
        const transactions = await this.transactionRepository
            .createQueryBuilder('transaction')
            .select(['transaction.metadata'])
            .where('transaction.metadata IS NOT NULL')
            .andWhere('transaction.metadata::text LIKE :pattern', { pattern: '%attachments%' })
            .getMany();
        const keys = new Set();
        for (const transaction of transactions) {
            const metadata = transaction.metadata || {};
            const attachments = metadata.attachments || [];
            for (const attachment of attachments) {
                if (attachment.storageKey) {
                    keys.add(attachment.storageKey);
                }
            }
        }
        return keys;
    }
};
exports.TransactionsService = TransactionsService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_DAY_AT_2AM),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TransactionsService.prototype, "cleanupOrphanedStorageFiles", null);
exports.TransactionsService = TransactionsService = TransactionsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.TransactionLineItem)),
    __param(2, (0, typeorm_1.InjectRepository)(document_processing_response_entity_1.DocumentProcessingResponse)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.AuditLog)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.ChangeSet)),
    __param(10, (0, common_1.Inject)((0, common_1.forwardRef)(() => transaction_pattern_service_1.TransactionPatternService))),
    __param(11, (0, bull_1.InjectQueue)(transaction_jobs_processor_1.TRANSACTION_JOBS_QUEUE)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        accounts_service_1.AccountsService,
        audit_service_1.AuditService,
        typeorm_2.DataSource,
        storage_service_1.StorageService,
        transaction_collaboration_service_1.TransactionCollaborationService,
        transaction_pattern_service_1.TransactionPatternService, Object])
], TransactionsService);
