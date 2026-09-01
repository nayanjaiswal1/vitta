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
exports.UserConnectionService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let UserConnectionService = class UserConnectionService {
    constructor(userConnectionRepository, userRepository, notificationRepository) {
        this.userConnectionRepository = userConnectionRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
    }
    normalisePair(a, b) {
        return a < b ? { userIdLow: a, userIdHigh: b } : { userIdLow: b, userIdHigh: a };
    }
    async createConnection(userId, targetUserId, _type, message) {
        if (userId === targetUserId) {
            throw new common_1.BadRequestException('Cannot connect with yourself');
        }
        const { userIdLow, userIdHigh } = this.normalisePair(userId, targetUserId);
        const existing = await this.userConnectionRepository.findOne({
            where: { userIdLow, userIdHigh },
        });
        if (existing) {
            if (existing.status === entities_1.ConnectionStatus.BLOCKED) {
                throw new common_1.BadRequestException('Cannot connect with this user');
            }
            if (existing.status === entities_1.ConnectionStatus.PENDING) {
                throw new common_1.BadRequestException('Connection request already pending');
            }
            if (existing.status === entities_1.ConnectionStatus.ACCEPTED) {
                return existing;
            }
        }
        const connection = this.userConnectionRepository.create({
            userIdLow,
            userIdHigh,
            initiatedByUserId: userId,
            status: entities_1.ConnectionStatus.PENDING,
            message,
        });
        const savedConnection = await this.userConnectionRepository.save(connection);
        await this.sendConnectionRequestNotification(savedConnection);
        return savedConnection;
    }
    async acceptConnection(connectionId, userId) {
        const connection = await this.userConnectionRepository.findOne({
            where: { id: connectionId },
            relations: ['userLow', 'userHigh'],
        });
        if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
            throw new common_1.BadRequestException('Connection request not found');
        }
        if (connection.status !== entities_1.ConnectionStatus.PENDING) {
            throw new common_1.BadRequestException('Connection is not pending');
        }
        connection.status = entities_1.ConnectionStatus.ACCEPTED;
        connection.acceptedAt = new Date();
        const updated = await this.userConnectionRepository.save(connection);
        await this.sendConnectionAcceptedNotification(updated);
        return updated;
    }
    async rejectConnection(connectionId, userId) {
        const connection = await this.userConnectionRepository.findOne({
            where: { id: connectionId },
        });
        if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
            throw new common_1.BadRequestException('Connection request not found');
        }
        await this.userConnectionRepository.remove(connection);
        return;
        connection.status = entities_1.ConnectionStatus.BLOCKED;
        await this.userConnectionRepository.save(connection);
    }
    async blockUser(userId, targetUserId) {
        const { userIdLow, userIdHigh } = this.normalisePair(userId, targetUserId);
        const connection = await this.userConnectionRepository.findOne({
            where: { userIdLow, userIdHigh },
        });
        if (connection) {
            connection.status = entities_1.ConnectionStatus.BLOCKED;
            connection.blockedAt = new Date();
            await this.userConnectionRepository.save(connection);
        }
        else {
            const blocked = this.userConnectionRepository.create({
                userIdLow,
                userIdHigh,
                initiatedByUserId: userId,
                status: entities_1.ConnectionStatus.BLOCKED,
                blockedAt: new Date(),
            });
            await this.userConnectionRepository.save(blocked);
        }
    }
    async removeConnection(userId, connectionId) {
        const connection = await this.userConnectionRepository.findOne({
            where: { id: connectionId },
        });
        if (!connection || (connection.userIdLow !== userId && connection.userIdHigh !== userId)) {
            throw new common_1.BadRequestException('Connection not found');
        }
        await this.userConnectionRepository.remove(connection);
    }
    async getConnectionRequests(userId) {
        return this.userConnectionRepository.find({
            where: [
                { userIdHigh: userId, status: entities_1.ConnectionStatus.PENDING },
                { userIdLow: userId, status: entities_1.ConnectionStatus.PENDING },
            ],
            relations: ['userLow', 'userHigh'],
            order: { createdAt: 'DESC' },
        });
    }
    async getSentRequests(userId) {
        return this.userConnectionRepository.find({
            where: [
                { userIdLow: userId, initiatedByUserId: userId, status: entities_1.ConnectionStatus.PENDING },
                { userIdHigh: userId, initiatedByUserId: userId, status: entities_1.ConnectionStatus.PENDING },
            ],
            relations: ['userLow', 'userHigh'],
            order: { createdAt: 'DESC' },
        });
    }
    async getConnections(userId) {
        return this.userConnectionRepository.find({
            where: [
                { userIdLow: userId, status: entities_1.ConnectionStatus.ACCEPTED },
                { userIdHigh: userId, status: entities_1.ConnectionStatus.ACCEPTED },
            ],
            relations: ['userLow', 'userHigh'],
            order: { acceptedAt: 'DESC' },
        });
    }
    async sendConnectionRequestNotification(connection) {
        const requester = await this.userRepository.findOne({
            where: { id: connection.initiatedByUserId },
        });
        if (!requester)
            return;
        const targetId = connection.initiatedByUserId === connection.userIdLow
            ? connection.userIdHigh
            : connection.userIdLow;
        const notification = this.notificationRepository.create({
            userId: targetId,
            kind: entities_1.NotificationKind.SYSTEM,
            title: 'New Connection Request',
            message: `${requester.firstName} ${requester.lastName} sent you a connection request`,
            metadata: {
                connectionId: connection.id,
                requesterId: requester.id,
                requesterName: `${requester.firstName} ${requester.lastName}`,
                requesterPhoto: requester.photoUrl,
                message: connection.message,
            },
            link: `/connections/requests`,
        });
        await this.notificationRepository.save(notification);
    }
    async sendConnectionAcceptedNotification(connection) {
        const accepter = await this.userRepository.findOne({
            where: { id: connection.userIdHigh },
        });
        if (!accepter)
            return;
        const notification = this.notificationRepository.create({
            userId: connection.userIdLow,
            kind: entities_1.NotificationKind.SYSTEM,
            title: 'Connection Request Accepted',
            message: `${accepter.firstName} ${accepter.lastName} accepted your connection request`,
            metadata: {
                connectionId: connection.id,
                accepterId: accepter.id,
                accepterName: `${accepter.firstName} ${accepter.lastName}`,
                accepterPhoto: accepter.photoUrl,
            },
            link: `/connections`,
        });
        await this.notificationRepository.save(notification);
    }
};
exports.UserConnectionService = UserConnectionService;
exports.UserConnectionService = UserConnectionService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.UserConnection)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Notification)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], UserConnectionService);
//# sourceMappingURL=user-connection.service.js.map