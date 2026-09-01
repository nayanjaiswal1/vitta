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
var NotificationsGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const socket_io_1 = require("socket.io");
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const notifications_service_1 = require("./notifications.service");
let NotificationsGateway = NotificationsGateway_1 = class NotificationsGateway {
    constructor(notificationsService) {
        this.notificationsService = notificationsService;
        this.logger = new common_1.Logger(NotificationsGateway_1.name);
        this.userSockets = new Map();
    }
    handleConnection(client) {
        this.logger.log(`Client connected: ${client.id}`);
    }
    handleDisconnect(client) {
        this.logger.log(`Client disconnected: ${client.id}`);
        if (client.userId) {
            const sockets = this.userSockets.get(client.userId) || [];
            const filtered = sockets.filter((id) => id !== client.id);
            if (filtered.length > 0) {
                this.userSockets.set(client.userId, filtered);
            }
            else {
                this.userSockets.delete(client.userId);
            }
        }
    }
    handleAuthenticate(client, userId) {
        client.userId = userId;
        const sockets = this.userSockets.get(userId) || [];
        sockets.push(client.id);
        this.userSockets.set(userId, sockets);
        this.logger.log(`Client ${client.id} authenticated as user ${userId}`);
        return { success: true, message: 'Authenticated successfully' };
    }
    async handleGetUnreadCount(client) {
        if (!client.userId) {
            return { error: 'Not authenticated' };
        }
        const count = await this.notificationsService.getUnreadCount(client.userId);
        return { count };
    }
    async sendNotificationToUser(userId, notification) {
        const socketIds = this.userSockets.get(userId);
        if (socketIds && socketIds.length > 0) {
            socketIds.forEach((socketId) => {
                this.server.to(socketId).emit('notification', notification);
            });
            const count = await this.notificationsService.getUnreadCount(userId);
            socketIds.forEach((socketId) => {
                this.server.to(socketId).emit('unreadCount', { count });
            });
        }
    }
    async broadcastNotification(userId, createDto) {
        const notification = await this.notificationsService.create(userId, createDto);
        await this.sendNotificationToUser(userId, notification);
        return notification;
    }
    async broadcastGroupEvent(groupId, event, data) {
        this.server.to(`group:${groupId}`).emit(event, data);
    }
    async broadcastPresence(groupId, userId, status) {
        this.server.to(`group:${groupId}`).emit('presence:update', {
            userId,
            status,
            timestamp: new Date().toISOString(),
        });
    }
    handleJoinGroup(client, groupId) {
        client.join(`group:${groupId}`);
        this.logger.log(`Client ${client.id} joined group ${groupId}`);
        return { success: true, message: `Joined group ${groupId}` };
    }
    handleLeaveGroup(client, groupId) {
        client.leave(`group:${groupId}`);
        this.logger.log(`Client ${client.id} left group ${groupId}`);
        return { success: true, message: `Left group ${groupId}` };
    }
};
exports.NotificationsGateway = NotificationsGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], NotificationsGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('authenticate'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], NotificationsGateway.prototype, "handleAuthenticate", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('getUnreadCount'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], NotificationsGateway.prototype, "handleGetUnreadCount", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('joinGroup'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], NotificationsGateway.prototype, "handleJoinGroup", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('leaveGroup'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], NotificationsGateway.prototype, "handleLeaveGroup", null);
exports.NotificationsGateway = NotificationsGateway = NotificationsGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:5173',
            credentials: true,
        },
        namespace: '/notifications',
    }),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [notifications_service_1.NotificationsService])
], NotificationsGateway);
//# sourceMappingURL=notifications.gateway.js.map