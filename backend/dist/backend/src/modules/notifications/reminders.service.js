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
exports.RemindersService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let RemindersService = class RemindersService {
    constructor(reminderRepository) {
        this.reminderRepository = reminderRepository;
    }
    async create(userId, createDto) {
        const reminder = this.reminderRepository.create({
            ...createDto,
            userId,
            kind: createDto.type,
        });
        return this.reminderRepository.save(reminder);
    }
    async findAll(userId, status) {
        const where = { userId };
        if (status) {
            where.status = status;
        }
        return this.reminderRepository.find({
            where,
            order: { dueDate: 'ASC' },
        });
    }
    async findActive(userId) {
        return this.findAll(userId, entities_1.ReminderStatus.ACTIVE);
    }
    async findOne(id, userId) {
        const reminder = await this.reminderRepository.findOne({
            where: { id, userId },
        });
        if (!reminder) {
            throw new common_1.NotFoundException('Reminder not found');
        }
        return reminder;
    }
    async update(id, userId, updateDto) {
        const reminder = await this.findOne(id, userId);
        Object.assign(reminder, updateDto);
        return this.reminderRepository.save(reminder);
    }
    async remove(id, userId) {
        const reminder = await this.findOne(id, userId);
        return this.reminderRepository.remove(reminder);
    }
    async markAsCompleted(id, userId) {
        const reminder = await this.findOne(id, userId);
        reminder.status = entities_1.ReminderStatus.COMPLETED;
        return this.reminderRepository.save(reminder);
    }
    async getUpcoming(userId, days = 7) {
        const now = new Date();
        const futureDate = new Date();
        futureDate.setDate(now.getDate() + days);
        return this.reminderRepository
            .createQueryBuilder('reminder')
            .where('reminder.userId = :userId', { userId })
            .andWhere('reminder.status = :status', { status: entities_1.ReminderStatus.ACTIVE })
            .andWhere('reminder.dueDate BETWEEN :now AND :futureDate', { now, futureDate })
            .orderBy('reminder.dueDate', 'ASC')
            .getMany();
    }
    async getOverdue(userId) {
        const now = new Date();
        return this.reminderRepository
            .createQueryBuilder('reminder')
            .where('reminder.userId = :userId', { userId })
            .andWhere('reminder.status = :status', { status: entities_1.ReminderStatus.ACTIVE })
            .andWhere('reminder.dueDate < :now', { now })
            .orderBy('reminder.dueDate', 'ASC')
            .getMany();
    }
    async getDueToday(userId) {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);
        return this.reminderRepository
            .createQueryBuilder('reminder')
            .where('reminder.userId = :userId', { userId })
            .andWhere('reminder.status = :status', { status: entities_1.ReminderStatus.ACTIVE })
            .andWhere('reminder.dueDate BETWEEN :start AND :end', {
            start: startOfDay,
            end: endOfDay,
        })
            .orderBy('reminder.dueDate', 'ASC')
            .getMany();
    }
    async getRemindersDueForNotification() {
        const reminders = await this.reminderRepository
            .createQueryBuilder('reminder')
            .where('reminder.status = :status', { status: entities_1.ReminderStatus.ACTIVE })
            .andWhere('reminder.notificationEnabled = :enabled', { enabled: true })
            .getMany();
        const now = new Date();
        const dueForNotification = [];
        for (const reminder of reminders) {
            const dueDate = new Date(reminder.dueDate);
            const notifyDate = new Date(dueDate);
            notifyDate.setDate(dueDate.getDate() - reminder.notifyDaysBefore);
            if (now.getFullYear() === notifyDate.getFullYear() &&
                now.getMonth() === notifyDate.getMonth() &&
                now.getDate() === notifyDate.getDate()) {
                dueForNotification.push(reminder);
            }
        }
        return dueForNotification;
    }
    async getSummary(userId) {
        const [active, overdue, upcoming] = await Promise.all([
            this.findActive(userId),
            this.getOverdue(userId),
            this.getUpcoming(userId, 7),
        ]);
        return {
            totalActive: active.length,
            overdue: overdue.length,
            upcomingWeek: upcoming.length,
            byType: {
                bill: active.filter((r) => r.kind === 'bill').length,
                repayment: active.filter((r) => r.kind === 'repayment').length,
                goal: active.filter((r) => r.kind === 'goal').length,
                custom: active.filter((r) => r.kind === 'custom').length,
            },
        };
    }
};
exports.RemindersService = RemindersService;
exports.RemindersService = RemindersService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Reminder)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], RemindersService);
//# sourceMappingURL=reminders.service.js.map