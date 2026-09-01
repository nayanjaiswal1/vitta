"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GdprService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const bcrypt = __importStar(require("bcryptjs"));
const entities_1 = require("../../database/entities");
let GdprService = class GdprService {
    constructor(userRepository, accountRepository, transactionRepository, categoryRepository, tagRepository, budgetRepository, groupMemberRepository, groupRepository, groupTransactionRepository, investmentRepository, lendBorrowRepository, notificationRepository, reminderRepository, emailConnectionRepository, importLogRepository, sessionRepository, auditLogRepository, deletedUserRepository, dataSource) {
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.tagRepository = tagRepository;
        this.budgetRepository = budgetRepository;
        this.groupMemberRepository = groupMemberRepository;
        this.groupRepository = groupRepository;
        this.groupTransactionRepository = groupTransactionRepository;
        this.investmentRepository = investmentRepository;
        this.lendBorrowRepository = lendBorrowRepository;
        this.notificationRepository = notificationRepository;
        this.reminderRepository = reminderRepository;
        this.emailConnectionRepository = emailConnectionRepository;
        this.importLogRepository = importLogRepository;
        this.sessionRepository = sessionRepository;
        this.auditLogRepository = auditLogRepository;
        this.deletedUserRepository = deletedUserRepository;
        this.dataSource = dataSource;
    }
    async exportUserData(userId) {
        const user = await this.userRepository.findOne({
            where: { id: userId },
        });
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const [accounts, transactions, categories, tags, budgets, groupMemberships, investments, lendBorrowRecords, notifications, reminders, emailConnections, importLogs, sessions, auditLogs,] = await Promise.all([
            this.accountRepository.find({ where: { user: { id: userId } } }),
            this.transactionRepository.find({
                where: { user: { id: userId } },
                relations: ['account', 'category', 'tags'],
            }),
            this.categoryRepository.find({ where: { user: { id: userId } } }),
            this.tagRepository.find({ where: { user: { id: userId } } }),
            this.budgetRepository.find({
                where: { user: { id: userId } },
                relations: ['category'],
            }),
            this.groupMemberRepository.find({
                where: { user: { id: userId } },
                relations: ['group'],
            }),
            this.investmentRepository.find({ where: { user: { id: userId } } }),
            this.lendBorrowRepository.find({ where: { paidByUserId: userId } }),
            this.notificationRepository.find({ where: { userId } }),
            this.reminderRepository.find({ where: { userId } }),
            this.emailConnectionRepository.find({ where: { userId } }),
            this.importLogRepository.find({ where: { userId } }),
            this.sessionRepository.find({ where: { userId } }),
            this.auditLogRepository.find({ where: { userId } }),
        ]);
        const groupIds = groupMemberships.map((gm) => gm.group.id);
        const groupTransactions = groupIds.length > 0
            ? await this.groupTransactionRepository
                .createQueryBuilder('gt')
                .where('gt.groupId IN (:...groupIds)', { groupIds })
                .getMany()
            : [];
        const sanitizedUser = {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            photoUrl: user.photoUrl,
            role: user.role,
            subscriptionTier: user.subscriptionTier,
            subscriptionExpiry: user.subscriptionExpiry,
            language: user.language,
            region: user.region,
            currency: user.currency,
            isActive: user.isActive,
            emailVerified: user.emailVerified,
            twoFactorEnabled: user.twoFactorEnabled,
            lastLoginAt: user.lastLoginAt,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
        const exportData = {
            metadata: {
                exportDate: new Date().toISOString(),
                userId: user.id,
                version: '1.0',
            },
            user: sanitizedUser,
            accounts: accounts.map((a) => ({
                id: a.id,
                name: a.name,
                type: a.type,
                balance: a.balance,
                currency: a.currency,
                isActive: a.isActive,
                createdAt: a.createdAt,
                updatedAt: a.updatedAt,
            })),
            transactions: transactions.map((t) => ({
                id: t.id,
                type: t.type,
                amount: t.amount,
                description: t.description,
                date: t.date,
                accountId: t.account?.id,
                categoryId: t.category?.id,
                categoryName: t.category?.name,
                tags: t.tags?.map((tag) => ({ id: tag.id, name: tag.name })),
                source: t.sourceKind,
                notes: t.notes,
                location: t.location,
                createdAt: t.createdAt,
                updatedAt: t.updatedAt,
            })),
            categories: categories.map((c) => ({
                id: c.id,
                name: c.name,
                type: c.type,
                icon: c.icon,
                color: c.color,
                parentId: c.parent?.id,
                createdAt: c.createdAt,
                updatedAt: c.updatedAt,
            })),
            tags: tags.map((t) => ({
                id: t.id,
                name: t.name,
                color: t.color,
                createdAt: t.createdAt,
                updatedAt: t.updatedAt,
            })),
            budgets: budgets.map((b) => ({
                id: b.id,
                name: b.name,
                amount: b.amount,
                period: b.period,
                type: b.type,
                categoryId: b.categoryId,
                categoryName: 'Unknown',
                startDate: b.startDate,
                endDate: b.endDate,
                alertThreshold: b.alertThreshold,
                createdAt: b.createdAt,
                updatedAt: b.updatedAt,
            })),
            groups: groupMemberships.map((gm) => ({
                id: gm.group.id,
                name: gm.group.name,
                description: gm.group.description,
                memberRole: gm.role,
                joinedAt: gm.createdAt,
            })),
            groupTransactions: groupTransactions.map((gt) => ({
                id: gt.id,
                groupId: gt.groupId,
                description: gt.description,
                amount: gt.amount,
                paidBy: gt.paidBy,
                splitType: gt.splitType,
                date: gt.date,
                createdAt: gt.createdAt,
            })),
            investments: investments.map((i) => ({
                id: i.id,
                name: i.name,
                type: i.instrument,
                symbol: i.symbol,
                quantity: i.quantity,
                purchasePrice: i.purchasePrice,
                currentPrice: i.currentPrice,
                purchaseDate: i.purchaseDate,
                createdAt: i.createdAt,
                updatedAt: i.updatedAt,
            })),
            lendBorrowRecords: lendBorrowRecords.map((lb) => ({
                id: lb.id,
                type: lb.type,
                amount: lb.amount,
                partyName: lb.partyName,
                description: lb.description,
                dueDate: lb.dueDate,
                status: lb.status,
                paidAmount: lb.paidAmount,
                createdAt: lb.createdAt,
                updatedAt: lb.updatedAt,
            })),
            notifications: notifications.map((n) => ({
                id: n.id,
                type: n.type,
                title: n.title,
                message: n.message,
                status: n.status,
                createdAt: n.createdAt,
            })),
            reminders: reminders.map((r) => ({
                id: r.id,
                type: r.type,
                title: r.title,
                description: r.description,
                dueDate: r.dueDate,
                frequency: r.frequency,
                status: r.status,
                createdAt: r.createdAt,
                updatedAt: r.updatedAt,
            })),
            emailConnections: emailConnections.map((ec) => ({
                id: ec.id,
                provider: ec.provider,
                email: ec.email,
                isActive: ec.status === entities_1.EmailConnectionStatus.CONNECTED,
                lastSyncedAt: ec.lastSyncAt,
                createdAt: ec.createdAt,
            })),
            importLogs: importLogs.map((il) => ({
                id: il.id,
                fileName: il.fileName,
                fileType: il.sourceKind,
                status: il.status,
                recordsImported: il.recordsImported,
                recordsFailed: il.recordsFailed,
                createdAt: il.createdAt,
            })),
            sessions: sessions.map((s) => ({
                id: s.id,
                userAgent: s.userAgent,
                ipAddress: s.ipAddress,
                deviceInfo: s.deviceInfo,
                lastActivityAt: s.lastActivityAt,
                createdAt: s.createdAt,
            })),
            auditLogs: auditLogs.map((al) => ({
                id: al.id,
                action: al.action,
                resource: al.resource,
                resourceId: al.resourceId,
                details: al.details,
                ipAddress: al.ipAddress,
                userAgent: al.userAgent,
                createdAt: al.createdAt,
            })),
        };
        return exportData;
    }
    async deleteUserAccount(userId, password, reason) {
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .where('user.id = :id', { id: userId })
            .getOne();
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
            throw new common_1.UnauthorizedException('Invalid password');
        }
        const queryRunner = this.dataSource.createQueryRunner();
        await queryRunner.connect();
        await queryRunner.startTransaction();
        try {
            await queryRunner.manager.delete(entities_1.Session, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.EmailConnection, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.ImportLog, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Reminder, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Notification, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.AuditLog, { userId });
            await queryRunner.manager.delete(entities_1.LedgerEntry, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.InvestmentLot, { user: { id: userId } });
            const groupMemberships = await queryRunner.manager.find(entities_1.LedgerGroupMember, {
                where: { user: { id: userId } },
                relations: ['group'],
            });
            const ownedGroups = groupMemberships.filter((gm) => gm.role === entities_1.LedgerMemberRole.ADMIN);
            const memberGroups = groupMemberships.filter((gm) => gm.role !== entities_1.LedgerMemberRole.ADMIN);
            for (const membership of ownedGroups) {
                const groupId = membership.group.id;
                const otherMembers = await queryRunner.manager.find(entities_1.LedgerGroupMember, {
                    where: { group: { id: groupId } },
                    relations: ['user'],
                });
                if (otherMembers.length > 1) {
                    const newOwner = otherMembers.find((m) => m.user.id !== userId);
                    if (newOwner) {
                        newOwner.role = entities_1.LedgerMemberRole.ADMIN;
                        await queryRunner.manager.save(entities_1.LedgerGroupMember, newOwner);
                    }
                }
                else {
                    await queryRunner.manager.delete(entities_1.LedgerEntry, { group: { id: groupId } });
                    await queryRunner.manager.delete(entities_1.LedgerGroupMember, { group: { id: groupId } });
                    await queryRunner.manager.delete(entities_1.LedgerGroup, { id: groupId });
                    continue;
                }
            }
            await queryRunner.manager.delete(entities_1.LedgerGroupMember, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Budget, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Transaction, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Account, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Tag, { user: { id: userId } });
            await queryRunner.manager.delete(entities_1.Category, { user: { id: userId } });
            const deletedUser = queryRunner.manager.create(entities_1.DeletedUser, {
                originalUserId: userId,
                reason: reason || null,
                metadata: JSON.stringify({
                    email: user.email,
                    deletedBy: 'user',
                    userRole: user.role,
                }),
            });
            await queryRunner.manager.save(entities_1.DeletedUser, deletedUser);
            await queryRunner.manager.delete(entities_1.User, { id: userId });
            await queryRunner.commitTransaction();
            return {
                message: 'Account successfully deleted',
                deletedAt: new Date().toISOString(),
            };
        }
        catch (error) {
            await queryRunner.rollbackTransaction();
            throw new common_1.BadRequestException(`Failed to delete account: ${error.message}`);
        }
        finally {
            await queryRunner.release();
        }
    }
};
exports.GdprService = GdprService;
exports.GdprService = GdprService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.Tag)),
    __param(5, (0, typeorm_1.InjectRepository)(entities_1.Budget)),
    __param(6, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroupMember)),
    __param(7, (0, typeorm_1.InjectRepository)(entities_1.LedgerGroup)),
    __param(8, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(9, (0, typeorm_1.InjectRepository)(entities_1.InvestmentLot)),
    __param(10, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(11, (0, typeorm_1.InjectRepository)(entities_1.Notification)),
    __param(12, (0, typeorm_1.InjectRepository)(entities_1.Reminder)),
    __param(13, (0, typeorm_1.InjectRepository)(entities_1.EmailConnection)),
    __param(14, (0, typeorm_1.InjectRepository)(entities_1.ImportLog)),
    __param(15, (0, typeorm_1.InjectRepository)(entities_1.Session)),
    __param(16, (0, typeorm_1.InjectRepository)(entities_1.AuditLog)),
    __param(17, (0, typeorm_1.InjectRepository)(entities_1.DeletedUser)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.DataSource])
], GdprService);
//# sourceMappingURL=gdpr.service.js.map