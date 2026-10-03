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
exports.BalanceSnapshotsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const account_balance_snapshot_entity_1 = require("../../database/entities/account-balance-snapshot.entity");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
const NET_CHANGE_SQL = 'SUM(CASE WHEN t.transferToAccountId = :accountId THEN t.amount WHEN t.type = :income THEN t.amount ELSE -t.amount END)';
let BalanceSnapshotsService = class BalanceSnapshotsService {
    constructor(snapshotRepo, accountRepo, transactionRepo) {
        this.snapshotRepo = snapshotRepo;
        this.accountRepo = accountRepo;
        this.transactionRepo = transactionRepo;
    }
    async getMonthlyMatrix(userId, year, month) {
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        const startStr = startDate.toISOString().split('T')[0];
        const endStr = endDate.toISOString().split('T')[0];
        const accounts = await this.accountRepo.find({
            where: { userId },
            order: { name: 'ASC' },
        });
        const snapshots = accounts.length
            ? await this.snapshotRepo.find({
                where: {
                    accountId: (0, typeorm_2.In)(accounts.map((a) => a.id)),
                    snapshotDate: (0, typeorm_2.Between)(new Date(startStr), new Date(endStr)),
                },
                order: { snapshotDate: 'ASC' },
            })
            : [];
        const snapshotMap = {};
        for (const snap of snapshots) {
            const dateKey = typeof snap.snapshotDate === 'string'
                ? snap.snapshotDate
                : new Date(snap.snapshotDate).toISOString().split('T')[0];
            if (!snapshotMap[snap.accountId]) {
                snapshotMap[snap.accountId] = {};
            }
            snapshotMap[snap.accountId][dateKey] = snap;
        }
        const daysInMonth = endDate.getDate();
        const dates = [];
        for (let d = 1; d <= daysInMonth; d++) {
            const date = new Date(year, month - 1, d);
            dates.push(date.toISOString().split('T')[0]);
        }
        return {
            accounts: accounts.map((a) => ({
                id: a.id,
                name: a.name,
                type: a.type,
                icon: a.icon,
                color: a.color,
                currency: a.currency,
            })),
            dates,
            snapshots: snapshotMap,
        };
    }
    async upsertSnapshot(userId, dto) {
        const account = await this.accountRepo.findOne({
            where: { id: dto.accountId, userId },
        });
        if (!account) {
            throw new common_1.NotFoundException('Account not found');
        }
        const prevBefore = await this.snapshotRepo
            .createQueryBuilder('s')
            .where('s.accountId = :accountId', { accountId: dto.accountId })
            .andWhere('s.snapshotDate < :date', { date: dto.date })
            .orderBy('s.snapshotDate', 'DESC')
            .getOne();
        const existing = await this.snapshotRepo.findOne({
            where: {
                accountId: dto.accountId,
                snapshotDate: new Date(dto.date),
            },
        });
        let snapshot;
        if (existing) {
            existing.balance = dto.balance;
            existing.notes = dto.notes ?? existing.notes;
            existing.isManualEntry = true;
            snapshot = await this.snapshotRepo.save(existing);
        }
        else {
            snapshot = (await this.snapshotRepo.save(this.snapshotRepo.create({
                recordedByUserId: userId,
                accountId: dto.accountId,
                snapshotDate: new Date(dto.date),
                balance: dto.balance,
                isManualEntry: true,
                notes: dto.notes,
            })));
        }
        const previousBalance = prevBefore ? Number(prevBefore.balance) : null;
        const difference = previousBalance !== null ? Number(dto.balance) - previousBalance : null;
        return {
            snapshot,
            previousBalance,
            difference,
        };
    }
    async bulkUpsert(userId, dto) {
        const results = [];
        for (const snap of dto.snapshots) {
            const result = await this.upsertSnapshot(userId, snap);
            results.push(result);
        }
        return results;
    }
    async calculateFromTransactions(userId, year, month) {
        const accounts = await this.accountRepo.find({ where: { userId } });
        const startDate = new Date(year, month - 1, 1);
        const endDate = new Date(year, month, 0);
        const daysInMonth = endDate.getDate();
        const results = [];
        for (const account of accounts) {
            const currentBalance = Number(account.balance);
            const transactionsAfterMonth = await this.transactionRepo
                .createQueryBuilder('t')
                .select(NET_CHANGE_SQL, 'netAfter')
                .where('t.userId = :userId', { userId })
                .andWhere('(t.accountId = :accountId OR t.transferToAccountId = :accountId)', {
                accountId: account.id,
            })
                .andWhere('t.date > :endDate', { endDate: endDate.toISOString().split('T')[0] })
                .setParameter('income', entities_2.TransactionType.INCOME)
                .getRawOne();
            const netAfterMonth = Number(transactionsAfterMonth?.netAfter || 0);
            const balanceAtMonthEnd = currentBalance - netAfterMonth;
            const dailyTotals = await this.transactionRepo
                .createQueryBuilder('t')
                .select('DATE(t.date)', 'txDate')
                .addSelect(NET_CHANGE_SQL, 'netAmount')
                .where('t.userId = :userId', { userId })
                .andWhere('(t.accountId = :accountId OR t.transferToAccountId = :accountId)', {
                accountId: account.id,
            })
                .andWhere('t.date >= :startDate', {
                startDate: startDate.toISOString().split('T')[0],
            })
                .andWhere('t.date <= :endDate', {
                endDate: endDate.toISOString().split('T')[0],
            })
                .setParameter('income', entities_2.TransactionType.INCOME)
                .groupBy('DATE(t.date)')
                .getRawMany();
            const dailyMap = {};
            for (const row of dailyTotals) {
                const dateKey = typeof row.txDate === 'string'
                    ? row.txDate
                    : new Date(row.txDate).toISOString().split('T')[0];
                dailyMap[dateKey] = Number(row.netAmount);
            }
            let runningBalance = balanceAtMonthEnd;
            const dayBalances = [];
            for (let d = daysInMonth; d >= 1; d--) {
                const dateStr = new Date(year, month - 1, d).toISOString().split('T')[0];
                dayBalances.unshift({ date: dateStr, balance: runningBalance });
                const dayNet = dailyMap[dateStr] || 0;
                runningBalance = runningBalance - dayNet;
            }
            const existingRows = await this.snapshotRepo.find({
                where: {
                    accountId: account.id,
                    snapshotDate: (0, typeorm_2.Between)(new Date(dayBalances[0].date), new Date(dayBalances[dayBalances.length - 1].date)),
                },
            });
            const existingByDate = new Map(existingRows.map((row) => [
                typeof row.snapshotDate === 'string'
                    ? row.snapshotDate
                    : new Date(row.snapshotDate).toISOString().split('T')[0],
                row,
            ]));
            const missing = dayBalances.filter((day) => !existingByDate.has(day.date));
            if (missing.length) {
                await this.snapshotRepo.save(missing.map((day) => this.snapshotRepo.create({
                    recordedByUserId: userId,
                    accountId: account.id,
                    snapshotDate: new Date(day.date),
                    balance: day.balance,
                    isManualEntry: false,
                })));
            }
            for (const day of dayBalances) {
                const existing = existingByDate.get(day.date);
                results.push({
                    accountId: account.id,
                    date: day.date,
                    balance: existing ? Number(existing.balance) : day.balance,
                });
            }
        }
        return { calculated: results.length, results };
    }
};
exports.BalanceSnapshotsService = BalanceSnapshotsService;
exports.BalanceSnapshotsService = BalanceSnapshotsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(account_balance_snapshot_entity_1.AccountBalanceSnapshot)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_2.Transaction)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], BalanceSnapshotsService);
