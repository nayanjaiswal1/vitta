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
exports.LendBorrowService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const LendBorrowStatus = {
    SETTLED: 'settled',
    PARTIAL: 'partial',
    PENDING: 'pending',
};
const LendBorrowType = { LEND: 'lend', BORROW: 'borrow' };
const groups_service_1 = require("../groups/groups.service");
const invitations_service_1 = require("../invitations/invitations.service");
let LendBorrowService = class LendBorrowService {
    constructor(lendBorrowRepository, userRepository, notificationRepository, groupsService, invitationsService) {
        this.lendBorrowRepository = lendBorrowRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.groupsService = groupsService;
        this.invitationsService = invitationsService;
    }
    async create(userId, createDto) {
        if (createDto.linkedUserId) {
            const linkedUser = await this.userRepository.findOne({
                where: { id: createDto.linkedUserId },
            });
            if (!linkedUser) {
                throw new common_1.NotFoundException('Linked user not found');
            }
            if (!createDto.personName) {
                createDto.personName = `${linkedUser.firstName} ${linkedUser.lastName}`;
            }
            if (!createDto.personEmail) {
                createDto.personEmail = linkedUser.email;
            }
        }
        if (createDto.isPlaceholder && createDto.sendInvitation && createDto.personEmail) {
            await this.invitationsService.create(userId, {
                email: createDto.personEmail,
                phone: createDto.personPhone,
                invitedName: createDto.personName,
            });
        }
        const lendBorrow = this.lendBorrowRepository.create({
            ...createDto,
            createdByUserId: userId,
            groupId: createDto.groupId,
        });
        const saved = await this.lendBorrowRepository.save(lendBorrow);
        if (createDto.linkedUserId) {
            await this.sendLendBorrowNotification(userId, createDto.linkedUserId, saved);
        }
        return saved;
    }
    async findAll(userId, _status) {
        const where = { createdByUserId: userId };
        return this.lendBorrowRepository.find({
            where,
            order: { date: 'DESC' },
        });
    }
    async findByType(userId, _type) {
        return this.lendBorrowRepository.find({
            where: { createdByUserId: userId },
            order: { date: 'DESC' },
        });
    }
    async findOne(id, userId) {
        const lendBorrow = await this.lendBorrowRepository.findOne({
            where: { id, createdByUserId: userId },
        });
        if (!lendBorrow) {
            throw new common_1.NotFoundException('Record not found');
        }
        return lendBorrow;
    }
    async update(id, userId, updateDto) {
        const lendBorrow = await this.findOne(id, userId);
        Object.assign(lendBorrow, updateDto);
        return this.lendBorrowRepository.save(lendBorrow);
    }
    async remove(id, userId) {
        const lendBorrow = await this.findOne(id, userId);
        return this.lendBorrowRepository.remove(lendBorrow);
    }
    async recordPayment(id, userId, paymentDto) {
        const lendBorrow = await this.findOne(id, userId);
        const lb = lendBorrow;
        if (lb.status === LendBorrowStatus.SETTLED) {
            throw new common_1.BadRequestException('This record is already settled');
        }
        const amountRemaining = Number(lendBorrow.amount) - Number(lb.amountPaid || 0);
        if (paymentDto.amount > amountRemaining) {
            throw new common_1.BadRequestException('Payment amount exceeds remaining amount');
        }
        lb.amountPaid = Number(lb.amountPaid || 0) + Number(paymentDto.amount);
        const newAmountRemaining = Number(lendBorrow.amount) - Number(lb.amountPaid);
        if (newAmountRemaining <= 0) {
            lb.status = LendBorrowStatus.SETTLED;
            lb.amountPaid = lendBorrow.amount;
        }
        else if (lb.amountPaid > 0) {
            lb.status = LendBorrowStatus.PARTIAL;
        }
        return this.lendBorrowRepository.save(lendBorrow);
    }
    async markAsSettled(id, userId) {
        const lendBorrow = await this.findOne(id, userId);
        const lb = lendBorrow;
        lb.amountPaid = lendBorrow.amount;
        lb.status = LendBorrowStatus.SETTLED;
        return this.lendBorrowRepository.save(lendBorrow);
    }
    async getSummary(userId) {
        const records = (await this.findAll(userId));
        const lentRecords = records.filter((r) => r.type === 'lend' || r.kind === 'lend');
        const borrowedRecords = records.filter((r) => r.type === 'borrow' || r.kind === 'borrow');
        const totalLent = lentRecords.reduce((sum, r) => sum + Number(r.amount), 0);
        const totalLentOutstanding = lentRecords
            .filter((r) => r.status !== LendBorrowStatus.SETTLED)
            .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid || 0)), 0);
        const totalBorrowed = borrowedRecords.reduce((sum, r) => sum + Number(r.amount), 0);
        const totalBorrowedOutstanding = borrowedRecords
            .filter((r) => r.status !== LendBorrowStatus.SETTLED)
            .reduce((sum, r) => sum + (Number(r.amount) - Number(r.amountPaid || 0)), 0);
        return {
            lending: {
                total: Number(totalLent.toFixed(2)),
                outstanding: Number(totalLentOutstanding.toFixed(2)),
                settled: Number((totalLent - totalLentOutstanding).toFixed(2)),
                count: lentRecords.length,
                pendingCount: lentRecords.filter((r) => r.status === LendBorrowStatus.PENDING).length,
            },
            borrowing: {
                total: Number(totalBorrowed.toFixed(2)),
                outstanding: Number(totalBorrowedOutstanding.toFixed(2)),
                settled: Number((totalBorrowed - totalBorrowedOutstanding).toFixed(2)),
                count: borrowedRecords.length,
                pendingCount: borrowedRecords.filter((r) => r.status === LendBorrowStatus.PENDING).length,
            },
            netPosition: Number((totalLentOutstanding - totalBorrowedOutstanding).toFixed(2)),
        };
    }
    async getUpcomingDue(userId) {
        const now = new Date();
        const upcoming = await this.lendBorrowRepository
            .createQueryBuilder('lendBorrow')
            .where('lendBorrow.userId = :userId', { userId })
            .andWhere('lendBorrow.status != :status', { status: LendBorrowStatus.SETTLED })
            .andWhere('lendBorrow.dueDate IS NOT NULL')
            .andWhere('lendBorrow.dueDate >= :now', { now })
            .orderBy('lendBorrow.dueDate', 'ASC')
            .limit(10)
            .getMany();
        return upcoming.map((record) => {
            const r = record;
            return {
                id: record.id,
                type: r.type || r.kind,
                personName: r.personName,
                amount: Number(record.amount) - Number(r.amountPaid || 0),
                dueDate: r.dueDate,
                description: record.description,
                daysUntilDue: Math.ceil((new Date(r.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
            };
        });
    }
    async getOverdue(userId) {
        const now = new Date();
        const overdue = await this.lendBorrowRepository
            .createQueryBuilder('lendBorrow')
            .where('lendBorrow.userId = :userId', { userId })
            .andWhere('lendBorrow.status != :status', { status: LendBorrowStatus.SETTLED })
            .andWhere('lendBorrow.dueDate IS NOT NULL')
            .andWhere('lendBorrow.dueDate < :now', { now })
            .orderBy('lendBorrow.dueDate', 'ASC')
            .getMany();
        return overdue.map((record) => {
            const r = record;
            return {
                id: record.id,
                type: r.type || r.kind,
                personName: r.personName,
                amount: Number(record.amount) - Number(r.amountPaid || 0),
                dueDate: r.dueDate,
                description: record.description,
                daysOverdue: Math.ceil((now.getTime() - new Date(r.dueDate).getTime()) / (1000 * 60 * 60 * 24)),
            };
        });
    }
    async convertToGroup(id, userId) {
        const lendBorrow = await this.findOne(id, userId);
        const lb = lendBorrow;
        if (lb.convertedToGroup) {
            throw new common_1.BadRequestException('This record has already been converted to a group');
        }
        if (lb.status === LendBorrowStatus.SETTLED) {
            throw new common_1.BadRequestException('Cannot convert a settled record to a group');
        }
        const lbType = lb.type || lb.kind;
        const groupName = lbType === 'lend' ? `Lent to ${lb.personName}` : `Borrowed from ${lb.personName}`;
        const group = await this.groupsService.createWithExternalContact(userId, {
            name: groupName,
            description: lendBorrow.description || `Converted from ${lbType} record`,
            currency: lendBorrow.currency,
            externalContact: {
                name: lb.personName,
                email: lb.personEmail,
                phone: lb.personPhone,
            },
            initialTransaction: {
                description: lendBorrow.description || `${lbType === 'lend' ? 'Lent' : 'Borrowed'} amount`,
                amount: Number(lendBorrow.amount),
                date: lendBorrow.date,
                paidBy: lbType === 'lend' ? userId : 'external',
                notes: lendBorrow.notes,
                attachments: lb.attachments,
            },
        });
        lb.convertedToGroup = true;
        lb.groupId = group?.id;
        await this.lendBorrowRepository.save(lendBorrow);
        return {
            success: true,
            groupId: group?.id,
            message: 'Successfully converted to shared expense group',
        };
    }
    async sendLendBorrowNotification(fromUserId, toUserId, lendBorrow) {
        const fromUser = await this.userRepository.findOne({ where: { id: fromUserId } });
        if (!fromUser)
            return;
        const lb = lendBorrow;
        const lbType = lb.type || lb.kind;
        const notificationMessage = lbType === 'lend'
            ? `${fromUser.firstName} ${fromUser.lastName} recorded that they lent you $${lendBorrow.amount}`
            : `${fromUser.firstName} ${fromUser.lastName} recorded that they borrowed $${lendBorrow.amount} from you`;
        const notification = this.notificationRepository.create({
            userId: toUserId,
            kind: entities_1.NotificationKind.DUE_REPAYMENT,
            title: 'New Lend/Borrow Record',
            message: notificationMessage,
            metadata: {
                lendBorrowId: lendBorrow.id,
                fromUserId,
                fromUserName: `${fromUser.firstName} ${fromUser.lastName}`,
                amount: lendBorrow.amount,
                type: lbType,
                description: lendBorrow.description,
            },
            link: `/shared-finance/lend-borrow/${lendBorrow.id}`,
        });
        await this.notificationRepository.save(notification);
    }
    async linkInvitationToRecord(invitationId, linkedUserId) {
        const records = await this.lendBorrowRepository.find({
            where: { metadata: { invitationId } },
        });
        for (const record of records) {
            const r = record;
            r.linkedUserId = linkedUserId;
            r.isPlaceholder = false;
            await this.lendBorrowRepository.save(record);
        }
    }
};
exports.LendBorrowService = LendBorrowService;
exports.LendBorrowService = LendBorrowService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.LedgerEntry)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Notification)),
    __param(3, (0, common_1.Inject)((0, common_1.forwardRef)(() => groups_service_1.GroupsService))),
    __param(4, (0, common_1.Inject)((0, common_1.forwardRef)(() => invitations_service_1.InvitationsService))),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        groups_service_1.GroupsService,
        invitations_service_1.InvitationsService])
], LendBorrowService);
//# sourceMappingURL=lend-borrow.service.js.map