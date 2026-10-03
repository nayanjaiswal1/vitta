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
        const splitErrors = await this.applySplits(userId, dto.splits ?? []);
        const allErrors = [...errors, ...(result.errors ?? [])];
        return {
            ...result,
            errors: allErrors.length ? allErrors : undefined,
            splitCount: (dto.splits?.length ?? 0) - splitErrors.length,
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
    async applySplits(userId, splits) {
        const errors = [];
        if (!splits.length)
            return errors;
        const [groups, rows] = await Promise.all([
            this.groupsService.findAllWithMembers(userId, { limit: MAX_GROUPS }),
            this.transactionRepository.find({
                where: { userId, id: (0, typeorm_2.In)(splits.map((s) => s.transactionId)) },
                select: ['id', 'type', 'amount'],
            }),
        ]);
        const byId = new Map(rows.map((t) => [t.id, t]));
        for (const split of splits) {
            try {
                const tx = byId.get(split.transactionId);
                if (!tx)
                    throw new Error('Transaction not found');
                if (tx.type === 'transfer')
                    throw new Error('a transfer cannot be split');
                const payload = this.splitPayload(split, Math.abs(Number(tx.amount)), tx.type === 'income', userId, this.findGroup(groups, split, userId));
                await this.groupsService.splitTransaction(userId, split.transactionId, payload);
            }
            catch (error) {
                errors.push({ id: split.transactionId, error: error.message });
            }
        }
        return errors;
    }
    findGroup(groups, split, me) {
        if (split.group)
            return groups.find((g) => key(g.name) === key(split.group));
        if (split.with.length !== 1)
            return undefined;
        const person = key(split.with[0]);
        return groups.find((g) => g.type === 'one_to_one' &&
            g.members.some((m) => m.userId !== me && key(m.displayLabel) === person));
    }
    splitPayload(split, amount, isIncome, me, group) {
        let base;
        let refs;
        if (group) {
            const idByName = new Map(group.members.filter((m) => m.userId !== me).map((m) => [key(m.displayLabel), m.id]));
            refs = split.with.map((name) => {
                const id = idByName.get(key(name));
                if (!id)
                    throw new Error(`${name} isn't in ${group.name}`);
                return id;
            });
            base = { groupId: group.id };
        }
        else {
            refs = split.with.map((_, i) => `new:${i}`);
            base = {
                newGroup: {
                    name: split.group || split.with.join(', '),
                    participants: split.with.map((displayName) => ({ displayName })),
                },
            };
        }
        if (isIncome) {
            if (refs.length !== 1)
                throw new Error('Money received can only come from one person');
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
