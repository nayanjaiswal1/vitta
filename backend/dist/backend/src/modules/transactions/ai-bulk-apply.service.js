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
exports.AiBulkApplyService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const common_2 = require("../../database/common");
const accounts_service_1 = require("../accounts/accounts.service");
const categories_service_1 = require("../categories/categories.service");
const groups_service_1 = require("../groups/groups.service");
const transactions_service_1 = require("./transactions.service");
const FALLBACK_PARENT_CATEGORY = 'Other';
const MAX_GROUPS = 1000;
const key = (name) => String(name).trim().toLowerCase();
function splitEqually(amount, keys) {
    if (keys.length === 0)
        return {};
    const base = Math.floor((amount / keys.length) * 100) / 100;
    const remainder = (0, common_2.round2)(amount - base * keys.length);
    return Object.fromEntries(keys.map((k, i) => [k, i === 0 ? (0, common_2.round2)(base + remainder) : base]));
}
let AiBulkApplyService = class AiBulkApplyService {
    constructor(transactionRepository, transactionsService, accountsService, categoriesService, groupsService) {
        this.transactionRepository = transactionRepository;
        this.transactionsService = transactionsService;
        this.accountsService = accountsService;
        this.categoriesService = categoriesService;
        this.groupsService = groupsService;
    }
    async apply(userId, dto) {
        const rawUpdates = dto.updates ?? [];
        const accountIdByName = await this.accountIds(userId, dto);
        const categoryIdByName = new Map((await this.categoriesService.findAll(userId)).map((c) => [key(c.name), c.id]));
        const typeById = await this.typesOf(rawUpdates.filter((u) => u.category !== undefined && u.type === undefined).map((u) => u.id));
        const errors = [];
        const updates = [];
        for (const { category, account, toAccount, ...patch } of rawUpdates) {
            try {
                if (account !== undefined && accountIdByName.has(key(account))) {
                    patch.accountId = accountIdByName.get(key(account));
                }
                if (toAccount !== undefined && accountIdByName.has(key(toAccount))) {
                    patch.transferToAccountId = accountIdByName.get(key(toAccount));
                }
                if (category !== undefined) {
                    const kind = (patch.type ?? typeById.get(patch.id)) === 'income' ? 'income' : 'expense';
                    patch.categoryId = await this.categoryId(userId, category, kind, dto, categoryIdByName);
                }
                updates.push(patch);
            }
            catch (error) {
                errors.push({ id: patch.id, error: error.message });
            }
        }
        const result = await this.transactionsService.bulkApply(userId, {
            updates,
            deleteIds: dto.deleteIds,
        });
        const splits = [...(dto.splits ?? [])];
        const linked = new Set(splits.map((x) => x.transactionId));
        const needsPerson = [];
        for (const u of rawUpdates) {
            if (u.type !== 'settlement' || linked.has(u.id))
                continue;
            const person = typeof u.name === 'string' ? u.name.trim() : '';
            if (person)
                splits.push({ transactionId: u.id, with: [person] });
            else
                needsPerson.push({ id: u.id, error: 'Settlement needs the person it was with' });
        }
        const splitErrors = [
            ...(await this.applyPeople(userId, splits, dto.theyPaid ?? [])),
            ...needsPerson,
        ];
        const allErrors = [...errors, ...(result.errors ?? [])];
        return {
            ...result,
            errors: allErrors.length ? allErrors : undefined,
            splitCount: splits.length + (dto.theyPaid?.length ?? 0) - splitErrors.length,
            splitErrors,
        };
    }
    async accountIds(userId, dto) {
        const { accounts } = await this.accountsService.findAll(userId, { limit: MAX_GROUPS });
        const idByName = new Map(accounts.map((a) => [key(a.name), a.id]));
        for (const account of dto.newAccounts ?? []) {
            if (idByName.has(key(account.name)))
                continue;
            const created = await this.accountsService.create(userId, {
                name: account.name,
                type: account.type,
                balance: 0,
            });
            idByName.set(key(account.name), created.id);
        }
        return idByName;
    }
    async typesOf(ids) {
        if (!ids.length)
            return new Map();
        const rows = await this.transactionRepository.find({
            where: { id: (0, typeorm_2.In)(ids) },
            select: ['id', 'type'],
        });
        return new Map(rows.map((t) => [t.id, t.type]));
    }
    async categoryId(userId, name, type, dto, idByName) {
        const k = key(name);
        if (!idByName.has(k)) {
            const parentName = dto.newCategories?.find((c) => key(c.name) === k)?.parent || FALLBACK_PARENT_CATEGORY;
            const parentKey = key(parentName);
            if (!idByName.has(parentKey)) {
                const parent = await this.categoriesService.create(userId, { name: parentName, type });
                idByName.set(parentKey, parent.id);
            }
            const created = await this.categoriesService.create(userId, {
                name: String(name),
                type,
                parentId: idByName.get(parentKey),
            });
            idByName.set(k, created.id);
        }
        return idByName.get(k);
    }
    async applyPeople(userId, splits, theyPaid) {
        const errors = [];
        if (!splits.length && !theyPaid.length)
            return errors;
        let groups = await this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS });
        const run = async (id, people, groupName, write) => {
            try {
                const group = this.findGroup(groups, people, groupName, userId);
                await write(this.groupTarget(people, groupName, userId, group));
                if (!group) {
                    groups = await this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS });
                }
            }
            catch (error) {
                errors.push({ id, error: error.message });
            }
        };
        const rows = splits.length
            ? await this.transactionRepository.find({
                where: { userId, id: (0, typeorm_2.In)(splits.map((s) => s.transactionId)) },
                select: ['id', 'type', 'amount'],
            })
            : [];
        const byId = new Map(rows.map((t) => [t.id, t]));
        for (const split of splits) {
            await run(split.transactionId, split.with, split.group, (target) => {
                const tx = byId.get(split.transactionId);
                if (!tx)
                    throw new Error('Transaction not found');
                if (tx.type === entities_1.TransactionType.TRANSFER)
                    throw new Error('a transfer cannot be split');
                return this.groupsService.splitTransaction(userId, tx.id, splitPayload(split, tx, userId, target));
            });
        }
        if (theyPaid.length) {
            const { currency } = await this.transactionRepository.manager.findOneOrFail(entities_1.User, {
                where: { id: userId },
                select: ['id', 'currency'],
            });
            for (const [index, entry] of theyPaid.entries()) {
                await run(`theyPaid:${index}`, [entry.paidBy], entry.group, ({ base, refs }) => {
                    const mine = (0, common_2.round2)(Math.min(Math.max(entry.myShare ?? entry.amount, 0), entry.amount));
                    const theirs = (0, common_2.round2)(entry.amount - mine);
                    return this.groupsService.addEntry(userId, {
                        ...base,
                        paidByMemberId: refs[0],
                        splitType: entities_1.LedgerSplitType.EXACT,
                        splits: {
                            ...(mine > 0 ? { [userId]: mine } : {}),
                            ...(theirs > 0 ? { [refs[0]]: theirs } : {}),
                        },
                    }, { description: entry.name, amount: entry.amount, currency, date: new Date(entry.date) });
                });
            }
        }
        return errors;
    }
    findGroup(groups, people, groupName, me) {
        if (groupName)
            return groups.find((g) => key(g.name) === key(groupName));
        if (people.length !== 1)
            return undefined;
        const person = key(people[0]);
        return groups.find((g) => g.type === 'one_to_one' &&
            g.members.some((m) => m.userId !== me && key(m.displayLabel) === person));
    }
    groupTarget(people, groupName, me, group) {
        if (!group) {
            return {
                refs: people.map((_, i) => `new:${i}`),
                base: {
                    newGroup: {
                        name: groupName || people.join(', '),
                        participants: people.map((displayName) => ({ displayName })),
                    },
                },
            };
        }
        const idByName = new Map(group.members.filter((m) => m.userId !== me).map((m) => [key(m.displayLabel), m.id]));
        return {
            refs: people.map((name) => {
                const id = idByName.get(key(name));
                if (!id)
                    throw new Error(`${name} isn't in ${group.name}`);
                return id;
            }),
            base: { groupId: group.id },
        };
    }
};
exports.AiBulkApplyService = AiBulkApplyService;
exports.AiBulkApplyService = AiBulkApplyService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        transactions_service_1.TransactionsService,
        accounts_service_1.AccountsService,
        categories_service_1.CategoriesService,
        groups_service_1.GroupsService])
], AiBulkApplyService);
function splitPayload(split, tx, me, { base, refs }) {
    const amount = Math.abs(Number(tx.amount));
    if (tx.type === entities_1.TransactionType.SETTLEMENT || tx.type === entities_1.TransactionType.INCOME) {
        if (refs.length !== 1)
            throw new Error('Money paid to or from people needs one person');
    }
    if (tx.type === entities_1.TransactionType.SETTLEMENT) {
        return { ...base, withMemberId: refs[0], splitType: entities_1.LedgerSplitType.EXACT };
    }
    if (tx.type === entities_1.TransactionType.INCOME) {
        return {
            ...base,
            paidByMemberId: refs[0],
            splitType: entities_1.LedgerSplitType.EXACT,
            splits: { [me]: amount },
        };
    }
    const mine = (0, common_2.round2)(Math.min(Math.max(split.myShare ?? amount / (refs.length + 1), 0), amount));
    return {
        ...base,
        paidByMemberId: me,
        splitType: entities_1.LedgerSplitType.EXACT,
        splits: { ...(mine > 0 ? { [me]: mine } : {}), ...splitEqually((0, common_2.round2)(amount - mine), refs) },
    };
}
