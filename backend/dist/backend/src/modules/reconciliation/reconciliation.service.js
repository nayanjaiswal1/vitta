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
exports.ReconciliationService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let ReconciliationService = class ReconciliationService {
    constructor(reconciliationRepository, reconciliationLineRepository, transactionRepository, accountRepository) {
        this.reconciliationRepository = reconciliationRepository;
        this.reconciliationLineRepository = reconciliationLineRepository;
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
    }
    async startReconciliation(userId, dto) {
        const account = await this.accountRepository.findOne({ where: { id: dto.accountId, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        if (account.type === entities_1.AccountType.CASH) {
            throw new common_1.BadRequestException('Cash accounts have no external statement to reconcile against');
        }
        const existing = await this.reconciliationRepository.findOne({
            where: { accountId: dto.accountId, userId, status: entities_1.ReconciliationStatus.IN_PROGRESS },
        });
        if (existing)
            throw new common_1.BadRequestException('An in-progress reconciliation already exists for this account');
        await this.accountRepository.update(dto.accountId, {
            reconciliationStatus: entities_1.AccountReconciliationStatus.IN_PROGRESS,
        });
        const reconciliation = this.reconciliationRepository.create({
            accountId: dto.accountId,
            userId,
            statementDate: new Date(dto.endDate ?? new Date()),
            statementBalance: dto.statementBalance,
            currency: account.currency ?? 'USD',
            notes: dto.notes ?? null,
            status: entities_1.ReconciliationStatus.IN_PROGRESS,
        });
        return this.reconciliationRepository.save(reconciliation);
    }
    async matchTransaction(userId, reconciliationId, dto) {
        const reconciliation = await this.findOne(reconciliationId, userId);
        if (reconciliation.status !== entities_1.ReconciliationStatus.IN_PROGRESS) {
            throw new common_1.BadRequestException('Reconciliation is not in progress');
        }
        const transaction = await this.transactionRepository.findOne({
            where: { id: dto.transactionId, userId },
        });
        if (!transaction)
            throw new common_1.NotFoundException('Transaction not found');
        let line = await this.reconciliationLineRepository.findOne({
            where: { reconciliationId, transactionId: dto.transactionId },
        });
        if (!line) {
            line = this.reconciliationLineRepository.create({
                reconciliationId,
                transactionId: dto.transactionId,
                isCleared: true,
                matchConfidence: dto.isManual
                    ? entities_1.ReconciliationMatchConfidence.MANUAL
                    : entities_1.ReconciliationMatchConfidence.HIGH,
                notes: dto.notes ?? null,
            });
        }
        else {
            line.isCleared = true;
            line.matchConfidence = entities_1.ReconciliationMatchConfidence.MANUAL;
            line.notes = dto.notes ?? line.notes;
        }
        return this.reconciliationLineRepository.save(line);
    }
    async unmatchTransaction(userId, reconciliationId, dto) {
        await this.findOne(reconciliationId, userId);
        const line = await this.reconciliationLineRepository.findOne({
            where: { id: dto.reconciliationTransactionId, reconciliationId },
        });
        if (!line)
            throw new common_1.NotFoundException('Reconciliation line not found');
        await this.reconciliationLineRepository.remove(line);
    }
    async completeReconciliation(userId, reconciliationId, dto) {
        const reconciliation = await this.findOne(reconciliationId, userId);
        if (reconciliation.status !== entities_1.ReconciliationStatus.IN_PROGRESS) {
            throw new common_1.BadRequestException('Reconciliation is not in progress');
        }
        reconciliation.status = entities_1.ReconciliationStatus.COMPLETED;
        reconciliation.completedAt = new Date();
        if (dto.notes)
            reconciliation.notes = dto.notes;
        await this.reconciliationRepository.save(reconciliation);
        await this.accountRepository.update(reconciliation.accountId, {
            reconciliationStatus: entities_1.AccountReconciliationStatus.RECONCILED,
            lastReconciledAt: new Date(),
            lastReconciledBalance: Number(reconciliation.statementBalance),
        });
        return reconciliation;
    }
    async cancelReconciliation(userId, reconciliationId) {
        const reconciliation = await this.findOne(reconciliationId, userId);
        if (reconciliation.status !== entities_1.ReconciliationStatus.IN_PROGRESS) {
            throw new common_1.BadRequestException('Reconciliation is not in progress');
        }
        reconciliation.status = entities_1.ReconciliationStatus.CANCELLED;
        await this.reconciliationRepository.save(reconciliation);
        await this.accountRepository.update(reconciliation.accountId, {
            reconciliationStatus: entities_1.AccountReconciliationStatus.NONE,
        });
    }
    async getReconciliation(userId, reconciliationId) {
        const reconciliation = await this.findOne(reconciliationId, userId);
        return this.withSummary(reconciliation, userId);
    }
    async withSummary(reconciliation, userId) {
        const [account, lines, accountTransactions] = await Promise.all([
            this.accountRepository.findOne({ where: { id: reconciliation.accountId, userId } }),
            this.reconciliationLineRepository.find({
                where: { reconciliationId: reconciliation.id },
                relations: ['transaction'],
                order: { createdAt: 'DESC' },
            }),
            this.transactionRepository.find({
                where: { accountId: reconciliation.accountId, userId },
                order: { date: 'DESC' },
            }),
        ]);
        const clearedTransactionIds = new Set(lines.map((line) => line.transactionId));
        const availableTransactions = accountTransactions.filter((t) => !clearedTransactionIds.has(t.id));
        const signedAmount = (t) => t.type === entities_1.TransactionType.EXPENSE ? -Number(t.amount) : Number(t.amount);
        const reconciledBalance = lines.reduce((sum, line) => sum + (line.transaction ? signedAmount(line.transaction) : 0), 0);
        const isLiability = !!account && [entities_1.AccountType.CARD, entities_1.AccountType.LOAN].includes(account.type);
        const comparableBalance = isLiability ? -reconciledBalance : reconciledBalance;
        const difference = Number(reconciliation.statementBalance) - comparableBalance;
        return {
            ...reconciliation,
            reconciliationLines: lines,
            availableTransactions,
            matchedCount: lines.length,
            unmatchedCount: availableTransactions.length,
            statementTransactionCount: lines.length + availableTransactions.length,
            reconciledBalance,
            difference,
        };
    }
    async getReconciliationHistory(userId, accountId) {
        const account = await this.accountRepository.findOne({ where: { id: accountId, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        return this.reconciliationRepository.find({
            where: { accountId, userId },
            order: { createdAt: 'DESC' },
            relations: ['account'],
        });
    }
    async getReconciliationLines(userId, reconciliationId) {
        await this.findOne(reconciliationId, userId);
        return this.reconciliationLineRepository.find({
            where: { reconciliationId },
            relations: ['transaction'],
        });
    }
    async autoMatchTransactions(userId, reconciliationId) {
        const reconciliation = await this.findOne(reconciliationId, userId);
        if (reconciliation.status !== entities_1.ReconciliationStatus.IN_PROGRESS) {
            throw new common_1.BadRequestException('Reconciliation is not in progress');
        }
        const transactions = await this.transactionRepository.find({
            where: { accountId: reconciliation.accountId, userId },
        });
        const existingLines = await this.reconciliationLineRepository.find({
            where: { reconciliationId },
        });
        const reconciledIds = new Set(existingLines.map((l) => l.transactionId));
        const toMatch = transactions.filter((t) => !reconciledIds.has(t.id));
        let matched = 0;
        for (const tx of toMatch) {
            const line = this.reconciliationLineRepository.create({
                reconciliationId,
                transactionId: tx.id,
                isCleared: false,
                matchConfidence: entities_1.ReconciliationMatchConfidence.LOW,
            });
            await this.reconciliationLineRepository.save(line);
            matched++;
        }
        return { matched };
    }
    async findOne(reconciliationId, userId) {
        const reconciliation = await this.reconciliationRepository.findOne({
            where: { id: reconciliationId, userId },
        });
        if (!reconciliation)
            throw new common_1.NotFoundException('Reconciliation not found');
        return reconciliation;
    }
};
exports.ReconciliationService = ReconciliationService;
exports.ReconciliationService = ReconciliationService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Reconciliation)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.ReconciliationLine)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], ReconciliationService);
//# sourceMappingURL=reconciliation.service.js.map