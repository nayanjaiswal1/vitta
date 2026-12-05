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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementSyncService = exports.CHANGE_SOURCE = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const account_matching_service_1 = require("../accounts/account-matching.service");
const transactions_service_1 = require("../transactions/transactions.service");
const groups_service_1 = require("../groups/groups.service");
const line_items_1 = require("../transactions/line-items");
const balance_effects_1 = require("../transactions/balance-effects");
const money_rules_1 = require("../transactions/money-rules");
const change_history_service_1 = require("../change-history/change-history.service");
const snapshot_1 = require("../change-history/snapshot");
const statement_format_1 = require("./statement-format");
const statement_matcher_1 = require("./statement-matcher");
exports.CHANGE_SOURCE = 'statement_sync';
const NEW_ACCOUNT_TYPE = {
    bank: entities_1.AccountType.BANK,
    card: entities_1.AccountType.CARD,
    wallet: entities_1.AccountType.WALLET,
    loan: entities_1.AccountType.LOAN,
    investment: entities_1.AccountType.INVESTMENT,
    other: entities_1.AccountType.OTHER,
};
let StatementSyncService = class StatementSyncService {
    constructor(accountRepository, transactionRepository, userSettingRepository, accountMatchingService, transactionsService, changeHistoryService, groupsService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.userSettingRepository = userSettingRepository;
        this.accountMatchingService = accountMatchingService;
        this.transactionsService = transactionsService;
        this.changeHistoryService = changeHistoryService;
        this.groupsService = groupsService;
    }
    async markVerified(userId, ids, label) {
        if (!ids.length)
            return;
        const stamp = { statementVerification: { at: new Date().toISOString(), label } };
        await this.transactionRepository
            .createQueryBuilder()
            .update(entities_1.Transaction)
            .set({ metadata: () => `COALESCE(metadata, '{}'::jsonb) || :stamp::jsonb` })
            .where('id IN (:...ids) AND user_id = :userId', { ids, userId })
            .setParameter('stamp', JSON.stringify(stamp))
            .execute();
    }
    async getKit(userId) {
        const [accounts, categories] = await Promise.all([
            this.syncableAccounts(userId),
            (0, line_items_1.itemCategoryNames)(this.transactionRepository.manager, userId),
        ]);
        return {
            prompt: (0, statement_format_1.buildPrompt)(accounts, categories),
            jsonTemplate: statement_format_1.JSON_TEMPLATE,
            moneyRules: money_rules_1.MONEY_RULES_TEXT,
        };
    }
    async preview(userId, file, accountOverrides) {
        let parsed;
        try {
            parsed = (0, statement_format_1.parseStatementFile)(file.buffer, file.originalname);
        }
        catch (error) {
            if (error instanceof statement_format_1.StatementFormatError)
                throw new common_1.BadRequestException(error.message);
            throw error;
        }
        const accounts = await this.syncableAccounts(userId);
        const statements = await Promise.all(parsed.map((statement, index) => this.previewStatement(userId, statement, accounts, accountOverrides[index])));
        await this.suggestTransfers(userId, statements, accounts);
        await this.suggestMoves(userId, statements);
        return {
            fileName: file.originalname,
            statements,
            accounts: accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
        };
    }
    async apply(userId, dto, onProgress) {
        const failures = [];
        const changes = [];
        const total = dto.creates.length + dto.updates.length + dto.deletes.length + (dto.balances?.length ?? 0);
        let done = 0;
        const tick = async (rows = 1) => {
            done += rows;
            await onProgress?.(Math.min(99, Math.floor((done * 100) / Math.max(total, 1))));
        };
        const newAccountIds = await this.createNewAccounts(userId, dto, changes, failures);
        const creates = dto.creates.flatMap((c) => {
            const accountId = c.accountId ?? (c.newAccountKey && newAccountIds.get(c.newAccountKey));
            return accountId ? [{ ...c, accountId }] : [];
        });
        const createsByAccount = new Map();
        for (const c of creates) {
            if (c.transferAccountId || c.moveTransactionId || c.personGroupId)
                continue;
            createsByAccount.set(c.accountId, [...(createsByAccount.get(c.accountId) ?? []), c]);
        }
        const typeOf = new Map((await this.accountRepository.find({
            where: { userId, id: (0, typeorm_2.In)([...createsByAccount.keys()]) },
            select: ['id', 'type'],
        })).map((a) => [a.id, a.type]));
        const asRefund = (c) => (0, statement_format_1.isCardRefund)(typeOf.get(c.accountId), c);
        let created = 0;
        let updated = 0;
        for (const [accountId, group] of createsByAccount) {
            try {
                const rows = await this.transactionsService.createBatchFromIngestion(userId, group.map((c) => ({
                    accountId,
                    date: toLocalDate(c.date),
                    time: c.time ?? null,
                    description: c.description,
                    ...(asRefund(c)
                        ? { amount: -c.amount, type: entities_1.TransactionType.EXPENSE }
                        : { amount: c.amount, type: c.type }),
                    referenceNumber: c.referenceNumber ?? null,
                    notes: c.notes,
                    categoryId: c.categoryId,
                    lineItems: c.items,
                    source: entities_1.TransactionSource.IMPORT_FILE,
                })));
                created += rows.length;
                for (const row of rows)
                    changes.push({ entity: 'transaction', id: row.id, action: 'create' });
            }
            catch (error) {
                failures.push({ kind: 'create', id: accountId, message: messageOf(error) });
            }
            await tick(group.length);
        }
        for (const c of creates.filter((x) => x.moveTransactionId && !x.transferAccountId && !x.personGroupId)) {
            try {
                const row = await this.transactionRepository.findOne({
                    where: { id: c.moveTransactionId, userId, accountId: (0, typeorm_2.Not)(c.accountId) },
                    select: ['id', 'type', 'amount', 'date', 'accountId', 'transferToAccountId'],
                });
                if (!row)
                    throw new common_1.BadRequestException('The transaction to move no longer exists');
                await this.transactionsService.update(row.id, userId, { accountId: c.accountId });
                changes.push({
                    entity: 'transaction',
                    id: row.id,
                    action: 'update',
                    before: (0, snapshot_1.transactionSnapshot)(row),
                });
                updated++;
            }
            catch (error) {
                failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
            }
            await tick();
        }
        for (const c of creates.filter((x) => x.transferAccountId || x.personGroupId)) {
            try {
                const change = c.transferAccountId
                    ? await this.applyTransfer(userId, c)
                    : await this.applyPersonPayment(userId, c);
                changes.push(change);
                if (change.action === 'update')
                    updated++;
                else
                    created++;
            }
            catch (error) {
                failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
            }
            await tick();
        }
        const rowsToUpdate = new Map((dto.updates.length
            ? await this.transactionRepository.find({
                where: { userId, id: (0, typeorm_2.In)(dto.updates.map((u) => u.transactionId)) },
                select: ['id', 'type', 'amount', 'date', 'accountId', 'transferToAccountId'],
            })
            : []).map((t) => [t.id, t]));
        const itemised = await this.itemisedIds(dto.updates.filter((u) => u.items?.length).map((u) => u.transactionId));
        for (const u of dto.updates) {
            const row = rowsToUpdate.get(u.transactionId);
            try {
                if (!row)
                    throw new common_1.BadRequestException('Transaction not found');
                const fields = statementFieldsToRow(u, row);
                const addItems = !!u.items?.length;
                if (addItems && itemised.has(row.id)) {
                    throw new common_1.BadRequestException('This transaction already has line items');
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
                    before: { ...(0, snapshot_1.transactionSnapshot)(row), ...(addItems && { lineItems: [] }) },
                });
                updated++;
            }
            catch (error) {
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
            }
            catch (error) {
                failures.push({ kind: 'delete', id, message: messageOf(error) });
            }
            await tick();
        }
        for (const b of dto.balances ?? []) {
            const accountId = b.accountId ?? (b.newAccountKey && newAccountIds.get(b.newAccountKey));
            if (!accountId)
                continue;
            try {
                const set = await (0, balance_effects_1.setBalanceAsOf)(this.accountRepository.manager, userId, accountId, b.date, b.amount);
                if (set) {
                    changes.push({
                        entity: 'account',
                        id: accountId,
                        action: 'update',
                        before: { balance: set.before },
                    });
                }
            }
            catch (error) {
                failures.push({ kind: 'balance', id: accountId, message: messageOf(error) });
            }
            await tick();
        }
        if (dto.reconciledAccountIds.length && failures.length === 0) {
            const accounts = await this.accountRepository.find({
                where: { id: (0, typeorm_2.In)(dto.reconciledAccountIds), userId },
                select: ['id', 'reconciliationStatus', 'lastReconciledAt'],
            });
            await this.accountRepository.update({ id: (0, typeorm_2.In)(accounts.map((a) => a.id)), userId }, {
                reconciliationStatus: entities_1.AccountReconciliationStatus.RECONCILED,
                lastReconciledAt: new Date(),
            });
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
        await this.markVerified(userId, [
            ...(dto.verifiedIds ?? []),
            ...changes.filter((c) => c.entity === 'transaction').map((c) => c.id),
        ].filter((id, i, all) => all.indexOf(id) === i && !dto.deletes.includes(id)), dto.label || 'Statement sync');
        const changeSet = await this.changeHistoryService.record(userId, exports.CHANGE_SOURCE, dto.label || 'Statement sync', changes, { created, updated, deleted, accountsCreated: newAccountIds.size });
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
    async createNewAccounts(userId, dto, changes, failures) {
        const ids = new Map();
        const wanted = (dto.newAccounts ?? []).filter((a, i, all) => all.findIndex((b) => b.key === a.key) === i &&
            dto.creates.some((c) => !c.accountId && c.newAccountKey === a.key));
        if (!wanted.length)
            return ids;
        const existing = await this.accountRepository.find({
            where: { userId },
            withDeleted: true,
            select: ['name', 'currency', 'isActive'],
        });
        const taken = new Set(existing.map((a) => a.name.trim().toLowerCase()));
        const settings = await this.userSettingRepository.findOne({
            where: { userId },
            select: ['currency'],
        });
        const defaultCurrency = settings?.currency || existing.find((a) => a.isActive)?.currency || 'USD';
        for (const a of wanted) {
            let name = a.name.trim();
            for (let n = 2; taken.has(name.toLowerCase()); n++)
                name = `${a.name.trim()} (${n})`;
            taken.add(name.toLowerCase());
            try {
                const saved = await this.accountRepository.save(this.accountRepository.create({
                    userId,
                    name,
                    type: NEW_ACCOUNT_TYPE[a.type],
                    currency: a.currency ?? defaultCurrency,
                    balance: a.openingBalance ?? 0,
                    bankName: a.bankName ?? null,
                    accountNumberLast4: a.accountNumberLast4 ?? null,
                }));
                ids.set(a.key, saved.id);
                changes.push({ entity: 'account', id: saved.id, action: 'create' });
            }
            catch (error) {
                failures.push({ kind: 'account', id: a.key, message: messageOf(error) });
            }
        }
        return ids;
    }
    async itemisedIds(ids) {
        if (!ids.length)
            return new Set();
        const rows = await this.transactionRepository.manager
            .getRepository(entities_1.TransactionLineItem)
            .createQueryBuilder('li')
            .select('DISTINCT li.transaction_id', 'id')
            .where('li.transaction_id IN (:...ids)', { ids })
            .getRawMany();
        return new Set(rows.map((r) => r.id));
    }
    syncableAccounts(userId) {
        return this.accountRepository.find({
            where: { userId, isActive: true, type: (0, typeorm_2.Not)(entities_1.AccountType.CASH) },
            order: { name: 'ASC' },
        });
    }
    async previewStatement(userId, statement, accounts, overrideAccountId) {
        const { account, matchReason } = await this.resolveAccount(userId, statement, accounts, overrideAccountId);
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
            balance: statement.balance && {
                ...statement.balance,
                app: account
                    ? await (0, balance_effects_1.balanceOn)(this.accountRepository.manager, account, statement.balance.date)
                    : null,
            },
        };
        if (!account || !statement.transactions.length) {
            return {
                ...base,
                lines: statement.transactions.map((tx) => ({ tx, match: null })),
                onlyInApp: [],
            };
        }
        const days = statement.transactions.map((tx) => tx.date).sort();
        const date = (0, typeorm_2.Between)(shiftDay(days[0], -statement_matcher_1.MATCH_WINDOW_DAYS), shiftDay(days[days.length - 1], statement_matcher_1.MATCH_WINDOW_DAYS));
        const existing = await this.transactionRepository.find({
            where: [
                { userId, accountId: account.id, mergedIntoId: (0, typeorm_2.IsNull)(), date },
                { userId, transferToAccountId: account.id, mergedIntoId: (0, typeorm_2.IsNull)(), date },
            ],
            select: [
                'id',
                'date',
                'time',
                'name',
                'amount',
                'type',
                'accountId',
                'transferToAccountId',
                'referenceNumber',
                'sourceKind',
                'documentRequestId',
                'metadata',
            ],
            order: { date: 'ASC' },
        });
        const itemised = await this.itemisedIds(existing.map((t) => t.id));
        const appTxs = existing.map((t) => ({
            ...toAppTx(t, account.id),
            hasItems: itemised.has(t.id),
        }));
        return { ...base, ...(0, statement_matcher_1.matchStatement)(statement.transactions, appTxs) };
    }
    async suggestTransfers(userId, statements, accounts) {
        const nameOf = new Map(accounts.map((a) => [a.id, a.name]));
        const open = statements.flatMap((st, statement) => st.account
            ? st.lines
                .filter((line) => !line.match)
                .map((line) => ({ statement, line, side: { accountId: st.account.id, ...line.tx } }))
            : []);
        const paired = new Set();
        for (const a of open) {
            if (paired.has(a) || a.line.tx.type !== 'expense')
                continue;
            const b = open.find((o) => !paired.has(o) && isOtherSide(a.side, o.side));
            if (!b)
                continue;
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
        const rest = open.filter((o) => !paired.has(o));
        if (!rest.length)
            return;
        const days = rest.map((o) => o.line.tx.date).sort();
        const candidates = await this.transactionRepository.find({
            where: {
                userId,
                mergedIntoId: (0, typeorm_2.IsNull)(),
                type: (0, typeorm_2.In)([entities_1.TransactionType.INCOME, entities_1.TransactionType.EXPENSE]),
                accountId: (0, typeorm_2.In)(accounts.map((a) => a.id)),
                amount: (0, typeorm_2.In)([...new Set(rest.map((o) => o.line.tx.amount))]),
                date: (0, typeorm_2.Between)(shiftDay(days[0], -statement_matcher_1.MATCH_WINDOW_DAYS), shiftDay(days[days.length - 1], statement_matcher_1.MATCH_WINDOW_DAYS)),
            },
            select: ['id', 'date', 'name', 'metadata', 'amount', 'type', 'accountId'],
        });
        const used = new Set();
        for (const o of rest) {
            const c = candidates.find((t) => !used.has(t.id) &&
                isOtherSide(o.side, {
                    accountId: t.accountId,
                    date: toIsoDay(t.date),
                    amount: Number(t.amount),
                    type: t.type,
                }));
            if (!c)
                continue;
            used.add(c.id);
            o.line.transfer = {
                accountId: c.accountId,
                accountName: nameOf.get(c.accountId) ?? '',
                existingTransactionId: c.id,
                existingDescription: c.description,
            };
        }
        const typeOf = new Map(accounts.map((a) => [a.id, a.type]));
        for (const o of rest) {
            if (o.line.transfer ||
                o.line.tx.type !== 'income' ||
                typeOf.get(o.side.accountId) !== entities_1.AccountType.CARD ||
                !(0, statement_format_1.isCardPayment)(o.line.tx.description))
                continue;
            const payer = await this.cardPayer(userId, o.side.accountId, accounts);
            if (payer)
                o.line.transfer = { accountId: payer.id, accountName: payer.name };
        }
        for (const o of rest) {
            if (o.line.transfer)
                continue;
            const text = o.line.tx.description.toLowerCase();
            const own = accounts.find((a) => a.id !== o.side.accountId && ownAccountTerms(a).some((term) => text.includes(term)));
            if (own)
                o.line.transfer = { accountId: own.id, accountName: own.name };
        }
        for (const o of open) {
            o.line.refund = !o.line.transfer && (0, statement_format_1.isCardRefund)(typeOf.get(o.side.accountId), o.line.tx);
        }
    }
    async suggestMoves(userId, statements) {
        const open = statements.flatMap((st) => st.account
            ? st.lines
                .filter((line) => !line.match && !line.transfer)
                .map((line) => ({ line, accountId: st.account.id }))
            : []);
        if (!open.length)
            return;
        const claimed = new Set(statements.flatMap((st) => st.lines.flatMap((l) => (l.match ? [l.match.id] : []))));
        const days = open.map((o) => o.line.tx.date).sort();
        const amounts = [...new Set(open.map((o) => o.line.tx.amount))];
        const candidates = await this.transactionRepository.find({
            where: {
                userId,
                mergedIntoId: (0, typeorm_2.IsNull)(),
                type: (0, typeorm_2.In)([entities_1.TransactionType.INCOME, entities_1.TransactionType.EXPENSE]),
                amount: (0, typeorm_2.In)([...amounts, ...amounts.map((a) => -a)]),
                date: (0, typeorm_2.Between)(shiftDay(days[0], -statement_matcher_1.MATCH_WINDOW_DAYS), shiftDay(days[days.length - 1], statement_matcher_1.MATCH_WINDOW_DAYS)),
            },
            select: ['id', 'date', 'name', 'metadata', 'amount', 'type', 'accountId'],
        });
        if (!candidates.length)
            return;
        const names = new Map((await this.accountRepository.find({
            where: { userId, id: (0, typeorm_2.In)([...new Set(candidates.map((t) => t.accountId))]) },
            select: ['id', 'name'],
        })).map((a) => [a.id, a.name]));
        const used = new Set();
        for (const { line, accountId } of open) {
            const best = candidates
                .filter((t) => {
                const a = toAppTx(t, t.accountId);
                return (t.accountId !== accountId &&
                    !claimed.has(t.id) &&
                    !used.has(t.id) &&
                    a.type === line.tx.type &&
                    a.amount === line.tx.amount &&
                    (0, statement_matcher_1.descriptionSimilarity)(line.tx.description, t.description) > 0);
            })
                .map((t) => ({
                t,
                gap: Math.abs((0, statement_matcher_1.dayNumber)(toIsoDay(t.date)) - (0, statement_matcher_1.dayNumber)(line.tx.date)),
            }))
                .filter((x) => x.gap <= statement_matcher_1.MATCH_WINDOW_DAYS)
                .sort((x, y) => x.gap - y.gap)[0]?.t;
            if (!best)
                continue;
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
    async cardPayer(userId, cardId, accounts) {
        const last = await this.transactionRepository.findOne({
            where: { userId, type: entities_1.TransactionType.TRANSFER, transferToAccountId: cardId },
            order: { date: 'DESC' },
            select: ['id', 'accountId'],
        });
        const banks = accounts.filter((a) => a.type === entities_1.AccountType.BANK);
        return accounts.find((a) => a.id === last?.accountId) ?? (banks.length === 1 ? banks[0] : null);
    }
    async applyTransfer(userId, c) {
        const other = c.transferAccountId;
        const [from, to] = c.type === 'expense' ? [c.accountId, other] : [other, c.accountId];
        const transfer = {
            type: entities_1.TransactionType.TRANSFER,
            accountId: from,
            transferToAccountId: to,
            amount: c.amount,
        };
        if (c.existingTransactionId) {
            const existing = await this.transactionRepository.findOne({
                where: { id: c.existingTransactionId, userId, accountId: other },
                select: ['id', 'type', 'amount', 'date', 'accountId', 'transferToAccountId'],
            });
            if (!existing)
                throw new common_1.BadRequestException('The matching transaction no longer exists');
            await this.transactionsService.update(existing.id, userId, transfer);
            return {
                entity: 'transaction',
                id: existing.id,
                action: 'update',
                before: (0, snapshot_1.transactionSnapshot)(existing),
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
                source: entities_1.TransactionSource.IMPORT_FILE,
            },
        ]);
        return { entity: 'transaction', id: row.id, action: 'create' };
    }
    async applyPersonPayment(userId, c) {
        const group = await this.groupsService.findOne(c.personGroupId, userId);
        const other = group?.members.find((m) => m.userId !== userId);
        if (!group || group.type !== entities_1.LedgerGroupType.ONE_TO_ONE || !other) {
            throw new common_1.BadRequestException('Pick a person you have a one-to-one ledger with');
        }
        const [row] = await this.transactionsService.createBatchFromIngestion(userId, [
            {
                accountId: c.accountId,
                type: entities_1.TransactionType.SETTLEMENT,
                amount: c.type === 'expense' ? c.amount : -c.amount,
                date: toLocalDate(c.date),
                time: c.time ?? null,
                description: c.description,
                referenceNumber: c.referenceNumber ?? null,
                notes: c.notes,
                source: entities_1.TransactionSource.IMPORT_FILE,
            },
        ]);
        if (!row)
            throw new common_1.BadRequestException('This date is locked');
        try {
            await this.groupsService.splitTransaction(userId, row.id, {
                groupId: group.id,
                withMemberId: other.id,
                splitType: entities_1.LedgerSplitType.EXACT,
            });
        }
        catch (error) {
            await this.transactionsService.remove(row.id, userId);
            throw error;
        }
        return { entity: 'transaction', id: row.id, action: 'create' };
    }
    async resolveAccount(userId, statement, accounts, overrideAccountId) {
        if (overrideAccountId) {
            const account = accounts.find((a) => a.id === overrideAccountId);
            if (!account)
                throw new common_1.BadRequestException('Selected account not found');
            return { account, matchReason: 'Chosen by you' };
        }
        const { name, accountNumberLast4, bankName, type } = statement.account;
        const byName = name && accounts.find((a) => a.name.trim().toLowerCase() === name.toLowerCase());
        if (byName)
            return { account: byName, matchReason: 'Account name' };
        if (type !== 'wallet' && (accountNumberLast4 || bankName)) {
            const best = await this.accountMatchingService.findBestMatchingAccount(userId, {
                accountNumberLast4,
                bankName,
            });
            if (best && accounts.some((a) => a.id === best.account.id)) {
                return { account: best.account, matchReason: best.matchReason };
            }
        }
        return { account: null, matchReason: null };
    }
};
exports.StatementSyncService = StatementSyncService;
exports.StatementSyncService = StatementSyncService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.UserSetting)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        account_matching_service_1.AccountMatchingService,
        transactions_service_1.TransactionsService,
        change_history_service_1.ChangeHistoryService,
        groups_service_1.GroupsService])
], StatementSyncService);
function isFromStatement(t) {
    return (!!t.metadata?.statementVerification ||
        !!t.documentRequestId ||
        t.sourceKind === entities_1.TransactionSource.IMPORT_DOCUMENT);
}
function toAppTx(t, accountId) {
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
    if (t.type === entities_1.TransactionType.TRANSFER) {
        const incoming = t.transferToAccountId === accountId;
        return {
            ...base,
            type: incoming ? 'income' : 'expense',
            kind: 'transfer',
            counterAccountId: (incoming ? t.accountId : t.transferToAccountId) ?? undefined,
        };
    }
    if (t.type === entities_1.TransactionType.EXPENSE && amount < 0) {
        return { ...base, type: 'income', kind: 'refund' };
    }
    const incoming = t.type === entities_1.TransactionType.INCOME || (t.type === entities_1.TransactionType.SETTLEMENT && amount < 0);
    return { ...base, type: incoming ? 'income' : 'expense' };
}
function statementFieldsToRow(u, row) {
    if (row?.type === entities_1.TransactionType.TRANSFER) {
        return u.amount !== undefined ? { amount: u.amount } : {};
    }
    if ((row?.type === entities_1.TransactionType.EXPENSE && Number(row.amount) < 0) ||
        row?.type === entities_1.TransactionType.SETTLEMENT) {
        if (u.amount === undefined && !u.type)
            return {};
        const abs = u.amount ?? Math.abs(Number(row.amount));
        const incoming = u.type ? u.type === 'income' : Number(row.amount) < 0;
        return { amount: incoming ? -abs : abs };
    }
    return {
        ...(u.amount !== undefined && { amount: u.amount }),
        ...(u.type && { type: u.type }),
    };
}
function ownAccountTerms(a) {
    return [a.name, a.bankName, ...(a.alternateBankNames ?? [])]
        .map((t) => t?.trim().toLowerCase() ?? '')
        .filter((t) => t.length >= 4);
}
function isOtherSide(a, b) {
    return (a.accountId !== b.accountId &&
        a.type !== b.type &&
        Math.abs(a.amount - b.amount) < 0.005 &&
        Math.abs(Date.parse(a.date.slice(0, 10)) - Date.parse(b.date.slice(0, 10))) <=
            statement_matcher_1.MATCH_WINDOW_DAYS * 86_400_000);
}
function messageOf(error) {
    const response = error?.response?.message;
    if (typeof response === 'string')
        return response;
    if (Array.isArray(response))
        return response.join(', ');
    return error instanceof Error ? error.message : 'Unknown error';
}
function toLocalDate(isoDay) {
    const [y, m, d] = isoDay.slice(0, 10).split('-').map(Number);
    return new Date(y, m - 1, d);
}
function toIsoDay(value) {
    if (typeof value === 'string')
        return value.slice(0, 10);
    const pad = (n) => String(n).padStart(2, '0');
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
}
function shiftDay(isoDay, days) {
    const d = new Date(`${isoDay}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}
