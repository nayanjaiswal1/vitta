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
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const MAX_NOTIFICATIONS = 200;
let NotificationsService = class NotificationsService {
    constructor(notificationRepository) {
        this.notificationRepository = notificationRepository;
    }
    async create(userId, createDto) {
        const notification = this.notificationRepository.create({
            ...createDto,
            userId,
        });
        return this.notificationRepository.save(notification);
    }
    async send(data) {
        const notification = this.notificationRepository.create({
            userId: data.userId,
            title: data.title,
            message: data.message,
            kind: data.type || entities_1.NotificationKind.SYSTEM,
            link: data.link,
            data: data.metadata || null,
        });
        return this.notificationRepository.save(notification);
    }
    async findAll(userId, status) {
        const where = { userId };
        if (status) {
            where.status = status;
        }
        return this.notificationRepository.find({
            where,
            order: { createdAt: 'DESC' },
            take: MAX_NOTIFICATIONS,
        });
    }
    async findOne(id, userId) {
        const notification = await this.notificationRepository.findOne({
            where: { id, userId },
        });
        if (!notification) {
            throw new common_1.NotFoundException('Notification not found');
        }
        return notification;
    }
    async update(id, userId, updateDto) {
        const notification = await this.findOne(id, userId);
        Object.assign(notification, updateDto);
        if (updateDto.status === entities_1.NotificationStatus.READ && !notification.readAt) {
            notification.readAt = new Date();
        }
        return this.notificationRepository.save(notification);
    }
    async remove(id, userId) {
        const notification = await this.findOne(id, userId);
        return this.notificationRepository.remove(notification);
    }
    async markAsRead(notificationIds, userId) {
        if (notificationIds.length === 0) {
            return [];
        }
        const notifications = await this.notificationRepository.find({
            where: { id: (0, typeorm_2.In)(notificationIds), userId },
        });
        notifications.forEach((notification) => {
            notification.status = entities_1.NotificationStatus.READ;
            notification.readAt = new Date();
        });
        return this.notificationRepository.save(notifications);
    }
    async markAllAsRead(userId) {
        await this.notificationRepository
            .createQueryBuilder()
            .update(entities_1.Notification)
            .set({
            status: entities_1.NotificationStatus.READ,
            readAt: new Date(),
        })
            .where('userId = :userId', { userId })
            .andWhere('status = :status', { status: entities_1.NotificationStatus.UNREAD })
            .execute();
        return { message: 'All notifications marked as read' };
    }
    async getUnreadCount(userId) {
        return this.notificationRepository.count({
            where: {
                userId,
                status: entities_1.NotificationStatus.UNREAD,
            },
        });
    }
    async deleteAll(userId) {
        await this.notificationRepository.delete({ userId });
        return { message: 'All notifications deleted' };
    }
    async createBudgetAlert(userId, budgetId, budgetName, percentage) {
        return this.create(userId, {
            title: 'Budget Alert',
            message: `You have reached ${percentage}% of your "${budgetName}" budget`,
            type: entities_1.NotificationKind.BUDGET_ALERT,
            data: { budgetId, percentage },
            link: `/budgets/${budgetId}`,
        });
    }
    async createRepaymentDueAlert(userId, lendBorrowId, personName, amount, daysUntilDue) {
        return this.create(userId, {
            title: 'Payment Due Soon',
            message: `Payment to ${personName} of $${amount} is due in ${daysUntilDue} day(s)`,
            type: entities_1.NotificationKind.DUE_REPAYMENT,
            data: { lendBorrowId, personName, amount, daysUntilDue },
            link: `/lend-borrow/${lendBorrowId}`,
        });
    }
    async createGroupSettlementAlert(userId, groupId, groupName, amount) {
        return this.create(userId, {
            title: 'LedgerGroup Settlement Required',
            message: `You owe $${amount} in group "${groupName}"`,
            type: entities_1.NotificationKind.LEDGER_SETTLEMENT_REQUESTED,
            data: { groupId, groupName, amount },
            link: `/groups/${groupId}`,
        });
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Notification)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], NotificationsService);
