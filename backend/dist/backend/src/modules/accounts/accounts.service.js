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
var AccountsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const encryption_util_1 = require("../../common/utils/encryption.util");
const audit_service_1 = require("../audit/audit.service");
const entities_2 = require("../../database/entities");
const balance_effects_1 = require("../transactions/balance-effects");
const INVESTED_BALANCE_SQL = `COALESCE(SUM(account.balance) FILTER (WHERE account.type = '${entities_1.AccountType.INVESTMENT}'), 0)`;
let AccountsService = AccountsService_1 = class AccountsService {
    constructor(accountRepository, dataSource, auditService) {
        this.accountRepository = accountRepository;
        this.dataSource = dataSource;
        this.auditService = auditService;
        this.logger = new common_1.Logger(AccountsService_1.name);
        this.SORTABLE_COLUMNS = new Set([
            'name',
            'balance',
            'type',
            'createdAt',
            'updatedAt',
            'reconciliationStatus',
        ]);
    }
    async create(userId, createDto) {
        const accountData = {
            name: createDto.name,
            type: createDto.type,
            balance: createDto.balance,
            currency: createDto.currency,
            bankName: createDto.institution,
            accountNumberLast4: createDto.accountNumber,
            description: createDto.description,
            statementPassword: createDto.statementPassword,
            ifscCode: createDto.ifscCode,
            matchingKeywords: createDto.matchingKeywords,
            userId,
        };
        if (accountData.statementPassword) {
            accountData.statementPassword = (0, encryption_util_1.encrypt)(accountData.statementPassword);
        }
        const account = this.accountRepository.create(accountData);
        const saved = await this.accountRepository.save(account);
        this.auditService
            .createAuditLog({
            userId,
            action: entities_2.AuditAction.CREATE,
            entityType: 'Account',
            entityId: saved.id,
            newValues: { name: saved.name, type: saved.type, balance: saved.balance },
            description: `Created account: ${saved.name}`,
        })
            .catch((err) => this.logger.error('Failed to create audit log', err));
        return saved;
    }
    async findAll(userId, filters = {}) {
        const { searchTerm, accountType, reconciliationStatus, minBalance, maxBalance, page = 1, limit = 50, sortBy = 'createdAt', sortOrder = 'DESC', includeArchived = false, } = filters;
        const safeSort = this.SORTABLE_COLUMNS.has(sortBy) ? sortBy : 'createdAt';
        const qb = this.accountRepository
            .createQueryBuilder('account')
            .where('account.userId = :userId', { userId });
        if (!includeArchived) {
            qb.andWhere('account.isActive = true');
        }
        if (searchTerm) {
            qb.andWhere('(LOWER(account.name) LIKE :term OR LOWER(account.bankName) LIKE :term)', {
                term: `%${searchTerm.toLowerCase()}%`,
            });
        }
        if (accountType) {
            qb.andWhere('account.type = :accountType', { accountType });
        }
        if (reconciliationStatus) {
            qb.andWhere('account.reconciliationStatus = :reconciliationStatus', {
                reconciliationStatus,
            });
        }
        if (minBalance !== undefined && !isNaN(minBalance)) {
            qb.andWhere('account.balance >= :minBalance', { minBalance });
        }
        if (maxBalance !== undefined && !isNaN(maxBalance)) {
            qb.andWhere('account.balance <= :maxBalance', { maxBalance });
        }
        const summaryQb = qb
            .clone()
            .select([
            'COUNT(*) AS "totalAccounts"',
            'COALESCE(SUM(account.balance), 0) AS "totalBalance"',
            `${INVESTED_BALANCE_SQL} AS "investedBalance"`,
        ]);
        const offset = (page - 1) * limit;
        qb.orderBy(`account.${safeSort}`, sortOrder).skip(offset).take(limit);
        const [summaryRaw, accounts] = await Promise.all([summaryQb.getRawOne(), qb.getMany()]);
        const decrypted = accounts.map((account) => this.decryptAccountPassword(account));
        return {
            accounts: decrypted,
            summary: {
                totalAccounts: parseInt(summaryRaw?.totalAccounts ?? '0', 10),
                totalBalance: parseFloat(summaryRaw?.totalBalance ?? '0'),
                investedBalance: parseFloat(summaryRaw?.investedBalance ?? '0'),
            },
            pagination: {
                page,
                limit,
                total: parseInt(summaryRaw?.totalAccounts ?? '0', 10),
                totalPages: Math.ceil(parseInt(summaryRaw?.totalAccounts ?? '0', 10) / limit),
                hasNextPage: page * limit < parseInt(summaryRaw?.totalAccounts ?? '0', 10),
            },
        };
    }
    async findOne(id, userId, opts = {}) {
        const account = await this.accountRepository.findOne({ where: { id, userId } });
        if (!account || (!account.isActive && !opts.includeInactive)) {
            throw new common_1.NotFoundException('Account not found');
        }
        return this.decryptAccountPassword(account);
    }
    async findDetail(id, userId) {
        const account = await this.findOne(id, userId, { includeInactive: true });
        const calculatedBalance = await (0, balance_effects_1.balanceEffectAfter)(this.accountRepository.manager, userId, id, '0001-01-01');
        return { ...account, calculatedBalance };
    }
    async update(id, userId, updateDto) {
        const account = await this.accountRepository.findOne({ where: { id, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        const oldValues = {
            name: account.name,
            type: account.type,
            balance: account.balance,
            description: account.description,
        };
        const updateData = {
            ...(updateDto.name !== undefined && { name: updateDto.name }),
            ...(updateDto.type !== undefined && { type: updateDto.type }),
            ...(updateDto.balance !== undefined && {
                balance: updateDto.balance,
                lastReconciledAt: new Date(),
                lastReconciledBalance: updateDto.balance,
            }),
            ...(updateDto.currency !== undefined && { currency: updateDto.currency }),
            ...(updateDto.institution !== undefined && { bankName: updateDto.institution }),
            ...(updateDto.accountNumber !== undefined && {
                accountNumberLast4: updateDto.accountNumber,
            }),
            ...(updateDto.description !== undefined && { description: updateDto.description }),
            ...(updateDto.statementPassword !== undefined && {
                statementPassword: updateDto.statementPassword,
            }),
            ...(updateDto.ifscCode !== undefined && { ifscCode: updateDto.ifscCode }),
        };
        if (updateData.statementPassword) {
            updateData.statementPassword = (0, encryption_util_1.encrypt)(updateData.statementPassword);
        }
        Object.assign(account, updateData);
        const saved = await this.accountRepository.save(account);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.UPDATE,
            entityType: 'Account',
            entityId: saved.id,
            oldValues,
            newValues: {
                name: saved.name,
                type: saved.type,
                balance: saved.balance,
                description: saved.description,
            },
            description: `Updated account: ${saved.name}`,
        });
        return saved;
    }
    async archive(id, userId) {
        const account = await this.accountRepository.findOne({ where: { id, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        const accountName = account.name;
        account.isActive = false;
        const saved = await this.accountRepository.save(account);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.DELETE,
            entityType: 'Account',
            entityId: saved.id,
            newValues: { name: accountName, isActive: false },
            description: `Archived account: ${accountName}`,
        });
        return saved;
    }
    async restore(id, userId) {
        const account = await this.accountRepository.findOne({ where: { id, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        account.isActive = true;
        const saved = await this.accountRepository.save(account);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.UPDATE,
            entityType: 'Account',
            entityId: saved.id,
            newValues: { isActive: true },
            description: `Restored account: ${saved.name}`,
        });
        return saved;
    }
    async hardDelete(id, userId) {
        const account = await this.accountRepository.findOne({ where: { id, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        const transactionCount = await this.dataSource
            .getRepository(entities_1.Transaction)
            .count({ where: { accountId: id, userId } });
        if (transactionCount > 0) {
            throw new common_1.BadRequestException(`Cannot permanently delete "${account.name}" — it has ${transactionCount} transaction${transactionCount === 1 ? '' : 's'}. Archive it instead, or delete those transactions first.`);
        }
        await this.accountRepository.remove(account);
        await this.auditService.createAuditLog({
            userId,
            action: entities_2.AuditAction.DELETE,
            entityType: 'Account',
            entityId: id,
            newValues: { name: account.name, permanentlyDeleted: true },
            description: `Permanently deleted account: ${account.name}`,
        });
        return { deleted: true };
    }
    async getSummary(userId) {
        const result = await this.accountRepository
            .createQueryBuilder('account')
            .where('account.userId = :userId', { userId })
            .select('COUNT(*)', 'totalAccounts')
            .addSelect('COALESCE(SUM(account.balance), 0)', 'totalBalance')
            .addSelect(INVESTED_BALANCE_SQL, 'investedBalance')
            .getRawOne();
        return {
            totalAccounts: parseInt(result?.totalAccounts ?? '0', 10),
            totalBalance: parseFloat(result?.totalBalance ?? '0'),
            investedBalance: parseFloat(result?.investedBalance ?? '0'),
        };
    }
    async updateBalance(accountId, amount, userId) {
        const account = await this.accountRepository.findOne({
            where: { id: accountId, userId },
        });
        if (!account) {
            throw new common_1.ForbiddenException('Account not found or access denied');
        }
        const result = await this.accountRepository.increment({ id: accountId }, 'balance', amount);
        if (result.affected === 0) {
            throw new common_1.InternalServerErrorException('Failed to update balance');
        }
        this.logger.log(`Balance updated for account ${accountId}: ${amount > 0 ? '+' : ''}${amount}`);
        return result;
    }
    async getStatementPassword(accountId, userId) {
        const account = await this.accountRepository.findOne({
            where: { id: accountId, userId },
            select: ['id', 'statementPassword'],
        });
        if (!account || !account.statementPassword)
            return null;
        try {
            return (0, encryption_util_1.decrypt)(account.statementPassword);
        }
        catch (error) {
            this.logger.error(`Failed to decrypt password for account ${accountId}`, error);
            throw new common_1.InternalServerErrorException('Failed to retrieve account password. The encryption key may have changed.');
        }
    }
    async saveStatementPassword(accountId, userId, password) {
        const account = await this.accountRepository.findOne({ where: { id: accountId, userId } });
        if (!account)
            throw new common_1.NotFoundException('Account not found');
        account.statementPassword = password ? (0, encryption_util_1.encrypt)(password) : null;
        await this.accountRepository.save(account);
        this.logger.log(`Statement password ${password ? 'saved' : 'removed'} for account ${accountId}`);
    }
    async createTempAccount(userId, source, accountInfo) {
        const tempAccount = this.accountRepository.create({
            userId,
            name: accountInfo.name || `Temp Account (${source})`,
            type: accountInfo.type || entities_1.AccountType.BANK,
            balance: 0,
            isTemporary: true,
            tempAccountSource: source,
            accountNumberLast4: accountInfo.accountNumber,
            bankName: accountInfo.bankName,
            description: `Temporary account created from ${source}. Please link to an existing account or convert to permanent.`,
        });
        const saved = await this.accountRepository.save(tempAccount);
        this.logger.log(`Created temporary account ${saved.id} from source: ${source}`);
        return saved;
    }
    async linkTempAccount(userId, tempAccountId, targetAccountId) {
        return this.dataSource.transaction(async (manager) => {
            const tempAccount = await manager.findOne(entities_1.Account, {
                where: { id: tempAccountId, userId, isTemporary: true },
            });
            if (!tempAccount)
                throw new common_1.NotFoundException('Temporary account not found');
            const targetAccount = await manager.findOne(entities_1.Account, {
                where: { id: targetAccountId, userId },
            });
            if (!targetAccount)
                throw new common_1.NotFoundException('Target account not found');
            const result = await manager.update(entities_1.Transaction, { accountId: tempAccountId }, { accountId: targetAccountId });
            tempAccount.linkedToAccountId = targetAccountId;
            tempAccount.isActive = false;
            await manager.save(tempAccount);
            const movedCount = result.affected || 0;
            this.logger.log(`Linked temp account ${tempAccountId} to ${targetAccountId}, moved ${movedCount} transactions`);
            return { movedTransactions: movedCount };
        });
    }
    async convertTempToPermanent(userId, tempAccountId) {
        const tempAccount = await this.accountRepository.findOne({
            where: { id: tempAccountId, userId, isTemporary: true },
        });
        if (!tempAccount)
            throw new common_1.NotFoundException('Temporary account not found');
        tempAccount.isTemporary = false;
        tempAccount.description = tempAccount.description?.replace(/Temporary account created from.*Please link to an existing account or convert to permanent\./, 'Account converted from temporary to permanent.');
        const saved = await this.accountRepository.save(tempAccount);
        this.logger.log(`Converted temporary account ${tempAccountId} to permanent`);
        return saved;
    }
    async getTempAccounts(userId) {
        return this.accountRepository.find({
            where: { userId, isTemporary: true },
            order: { createdAt: 'DESC' },
        });
    }
    decryptAccountPassword(account) {
        let decryptedPassword = null;
        if (account.statementPassword) {
            try {
                decryptedPassword = (0, encryption_util_1.decrypt)(account.statementPassword);
            }
            catch (error) {
                this.logger.error(`Failed to decrypt password for account ${account.id}`, error);
            }
        }
        return { ...account, statementPassword: decryptedPassword };
    }
};
exports.AccountsService = AccountsService;
exports.AccountsService = AccountsService = AccountsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.DataSource,
        audit_service_1.AuditService])
], AccountsService);
