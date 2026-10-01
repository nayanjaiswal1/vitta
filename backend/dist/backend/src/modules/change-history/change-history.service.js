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
exports.ChangeHistoryService = void 0;
exports.transactionSnapshot = transactionSnapshot;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const transactions_service_1 = require("../transactions/transactions.service");
const LIST_LIMIT = 50;
function transactionSnapshot(t) {
    const date = typeof t.date === 'string' ? t.date.slice(0, 10) : isoDay(t.date);
    return {
        accountId: t.accountId,
        transferToAccountId: t.transferToAccountId,
        type: t.type,
        amount: Number(t.amount),
        date,
    };
}
let ChangeHistoryService = class ChangeHistoryService {
    constructor(changeSetRepository, accountRepository, transactionRepository, transactionsService) {
        this.changeSetRepository = changeSetRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.transactionsService = transactionsService;
    }
    async record(userId, source, label, changes, summary = {}) {
        if (!changes.length)
            return null;
        return this.changeSetRepository.save(this.changeSetRepository.create({
            userId,
            source,
            label: label.slice(0, 255),
            changes,
            summary,
        }));
    }
    async list(userId, source) {
        const sets = await this.changeSetRepository.find({
            where: { userId, ...(source && { source }) },
            order: { createdAt: 'DESC' },
            take: LIST_LIMIT,
        });
        return sets.map(({ changes, ...set }) => ({ ...set, changeCount: changes.length }));
    }
    async revert(userId, id) {
        const target = await this.changeSetRepository.findOne({ where: { id, userId } });
        if (!target)
            throw new common_1.NotFoundException('Change not found');
        if (target.revertedAt)
            throw new common_1.BadRequestException('This change was already reverted');
        const toRevert = await this.changeSetRepository.find({
            where: { userId, revertedAt: (0, typeorm_2.IsNull)(), createdAt: (0, typeorm_2.MoreThanOrEqual)(target.createdAt) },
            order: { createdAt: 'DESC' },
        });
        const result = { reverted: [], failures: [] };
        for (const set of toRevert) {
            const failures = await this.revertOne(userId, set);
            if (failures.length) {
                result.failures.push(...failures.map((f) => ({ changeSetId: set.id, ...f })));
                break;
            }
            await this.changeSetRepository.update(set.id, { revertedAt: new Date() });
            result.reverted.push(set.id);
        }
        return result;
    }
    async revertOne(userId, set) {
        const failures = [];
        for (const change of [...set.changes].reverse()) {
            try {
                await this.undo(userId, change);
            }
            catch (error) {
                failures.push({ entity: change.entity, id: change.id, message: messageOf(error) });
            }
        }
        return failures;
    }
    async undo(userId, { entity, id, action, before }) {
        if (entity === 'transaction') {
            if (action === 'create') {
                const live = await this.transactionRepository.exist({ where: { id, userId } });
                if (live)
                    await this.transactionsService.remove(id, userId);
            }
            else if (action === 'update') {
                await this.transactionsService.update(id, userId, before);
            }
            else {
                await this.transactionsService.restore(id, userId);
            }
            return;
        }
        if (action === 'create') {
            const inUse = await this.transactionRepository.exist({
                where: [
                    { userId, accountId: id },
                    { userId, transferToAccountId: id },
                ],
            });
            if (inUse) {
                throw new common_1.BadRequestException('The account has other transactions now; left in place');
            }
            await this.accountRepository.softDelete({ id, userId });
        }
        else if (action === 'update') {
            await this.accountRepository.update({ id, userId }, before);
        }
        else {
            await this.accountRepository.restore({ id, userId });
        }
    }
};
exports.ChangeHistoryService = ChangeHistoryService;
exports.ChangeHistoryService = ChangeHistoryService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.ChangeSet)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        transactions_service_1.TransactionsService])
], ChangeHistoryService);
function isoDay(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function messageOf(error) {
    const response = error?.response?.message;
    if (typeof response === 'string')
        return response;
    if (Array.isArray(response))
        return response.join(', ');
    return error instanceof Error ? error.message : 'Unknown error';
}
