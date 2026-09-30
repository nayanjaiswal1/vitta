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
exports.StatementSyncService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const account_matching_service_1 = require("../accounts/account-matching.service");
const transactions_service_1 = require("../transactions/transactions.service");
const statement_format_1 = require("./statement-format");
const statement_matcher_1 = require("./statement-matcher");
let StatementSyncService = class StatementSyncService {
    constructor(accountRepository, transactionRepository, accountMatchingService, transactionsService) {
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.accountMatchingService = accountMatchingService;
        this.transactionsService = transactionsService;
    }
    async getKit(userId) {
        const accounts = await this.syncableAccounts(userId);
        return { prompt: (0, statement_format_1.buildPrompt)(accounts), jsonTemplate: statement_format_1.JSON_TEMPLATE };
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
        return {
            fileName: file.originalname,
            statements,
            accounts: accounts.map((a) => ({ id: a.id, name: a.name, type: a.type })),
        };
    }
    async apply(userId, dto) {
        const failures = [];
        const createsByAccount = new Map();
        for (const c of dto.creates) {
            if (c.transferAccountId)
                continue;
            createsByAccount.set(c.accountId, [...(createsByAccount.get(c.accountId) ?? []), c]);
        }
        let created = 0;
        let updated = 0;
        for (const [accountId, creates] of createsByAccount) {
            try {
                const rows = await this.transactionsService.createBatchFromIngestion(userId, creates.map((c) => ({
                    accountId,
                    date: toLocalDate(c.date),
                    description: c.description,
                    amount: c.amount,
                    type: c.type,
                    referenceNumber: c.referenceNumber ?? null,
                    source: entities_1.TransactionSource.IMPORT_FILE,
                })));
                created += rows.length;
            }
            catch (error) {
                failures.push({ kind: 'create', id: accountId, message: messageOf(error) });
            }
        }
        for (const c of dto.creates.filter((x) => x.transferAccountId)) {
            try {
                if (await this.applyTransfer(userId, c))
                    updated++;
                else
                    created++;
            }
            catch (error) {
                failures.push({ kind: 'create', id: c.accountId, message: messageOf(error) });
            }
        }
        const rowsToUpdate = new Map((dto.updates.length
            ? await this.transactionRepository.find({
                where: { userId, id: (0, typeorm_2.In)(dto.updates.map((u) => u.transactionId)) },
                select: ['id', 'type', 'amount'],
            })
            : []).map((t) => [t.id, t]));
        for (const u of dto.updates) {
            try {
                await this.transactionsService.update(u.transactionId, userId, {
                    ...(u.date && { date: toLocalDate(u.date) }),
                    ...statementFieldsToRow(u, rowsToUpdate.get(u.transactionId)),
                });
                updated++;
            }
            catch (error) {
                failures.push({ kind: 'update', id: u.transactionId, message: messageOf(error) });
            }
        }
        let deleted = 0;
        for (const id of dto.deletes) {
            try {
                await this.transactionsService.remove(id, userId);
                deleted++;
            }
            catch (error) {
                failures.push({ kind: 'delete', id, message: messageOf(error) });
            }
        }
        if (dto.reconciledAccountIds.length && failures.length === 0) {
            await this.accountRepository.update({ id: (0, typeorm_2.In)(dto.reconciledAccountIds), userId }, {
                reconciliationStatus: entities_1.AccountReconciliationStatus.RECONCILED,
                lastReconciledAt: new Date(),
            });
        }
        return { created, updated, deleted, failures };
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
            select: ['id', 'date', 'description', 'amount', 'type', 'accountId'],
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
                select: ['id'],
            });
            if (!existing)
                throw new common_1.BadRequestException('The matching transaction no longer exists');
            await this.transactionsService.update(existing.id, userId, transfer);
            return true;
        }
        await this.transactionsService.createBatchFromIngestion(userId, [
            {
                ...transfer,
                date: toLocalDate(c.date),
                description: c.description,
                referenceNumber: c.referenceNumber ?? null,
                source: entities_1.TransactionSource.IMPORT_FILE,
            },
        ]);
        return false;
    }
    async resolveAccount(userId, statement, accounts, overrideAccountId) {
        if (overrideAccountId) {
            const account = accounts.find((a) => a.id === overrideAccountId);
            if (!account)
                throw new common_1.BadRequestException('Selected account not found');
            return { account, matchReason: 'Chosen by you' };
        }
        const { name, accountNumberLast4, bankName } = statement.account;
        const byName = name && accounts.find((a) => a.name.trim().toLowerCase() === name.toLowerCase());
        if (byName)
            return { account: byName, matchReason: 'Account name' };
        if (accountNumberLast4 || bankName) {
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
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        account_matching_service_1.AccountMatchingService,
        transactions_service_1.TransactionsService])
], StatementSyncService);
function toAppTx(t, accountId) {
    const amount = Number(t.amount);
    const base = {
        id: t.id,
        date: toIsoDay(t.date),
        description: t.description,
        amount: Math.abs(amount),
        referenceNumber: t.referenceNumber,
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
    return { ...base, type: t.type === entities_1.TransactionType.INCOME ? 'income' : 'expense' };
}
function statementFieldsToRow(u, row) {
    if (row?.type === entities_1.TransactionType.TRANSFER) {
        return u.amount !== undefined ? { amount: u.amount } : {};
    }
    if (row?.type === entities_1.TransactionType.EXPENSE && Number(row.amount) < 0) {
        if (u.amount === undefined && !u.type)
            return {};
        const abs = u.amount ?? Math.abs(Number(row.amount));
        return { amount: (u.type ?? 'income') === 'income' ? -abs : abs };
    }
    return {
        ...(u.amount !== undefined && { amount: u.amount }),
        ...(u.type && { type: u.type }),
    };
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
