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
exports.UserSearchController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const user_search_service_1 = require("./user-search.service");
const user_connection_service_1 = require("./user-connection.service");
const invitations_service_1 = require("../invitations/invitations.service");
const user_search_dto_1 = require("./dto/user-search.dto");
let UserSearchController = class UserSearchController {
    constructor(userSearchService, userConnectionService, invitationsService) {
        this.userSearchService = userSearchService;
        this.userConnectionService = userConnectionService;
        this.invitationsService = invitationsService;
    }
    async searchUsers(req, searchDto) {
        const userId = req.user.id;
        return this.userSearchService.searchUsers(userId, searchDto);
    }
    async getConnections(req) {
        const userId = req.user.id;
        const connections = await this.userConnectionService.getConnections(userId);
        return {
            connections: connections.map((conn) => {
                const connectedUser = conn.userIdLow === userId ? conn.userHigh : conn.userLow;
                return {
                    id: conn.id,
                    user: connectedUser
                        ? {
                            id: connectedUser.id,
                            firstName: connectedUser.firstName,
                            lastName: connectedUser.lastName,
                            email: connectedUser.email,
                            photoUrl: connectedUser.photoUrl,
                        }
                        : null,
                    status: conn.status,
                    since: conn.acceptedAt,
                };
            }),
        };
    }
    async getConnectionRequests(req) {
        const userId = req.user.id;
        const requests = await this.userConnectionService.getConnectionRequests(userId);
        return {
            requests: requests.map((conn) => {
                const requester = conn.initiatedByUserId === conn.userIdLow ? conn.userLow : conn.userHigh;
                return {
                    id: conn.id,
                    user: requester
                        ? {
                            id: requester.id,
                            firstName: requester.firstName,
                            lastName: requester.lastName,
                            email: requester.email,
                            photoUrl: requester.photoUrl,
                        }
                        : null,
                    message: conn.message,
                    createdAt: conn.createdAt,
                };
            }),
        };
    }
    async getSentRequests(req) {
        const userId = req.user.id;
        const requests = await this.userConnectionService.getSentRequests(userId);
        return {
            requests: requests.map((conn) => {
                const targetUser = conn.initiatedByUserId === conn.userIdLow ? conn.userHigh : conn.userLow;
                return {
                    id: conn.id,
                    user: targetUser
                        ? {
                            id: targetUser.id,
                            firstName: targetUser.firstName,
                            lastName: targetUser.lastName,
                            email: targetUser.email,
                            photoUrl: targetUser.photoUrl,
                        }
                        : null,
                    message: conn.message,
                    createdAt: conn.createdAt,
                };
            }),
        };
    }
    async createConnection(req, body) {
        const userId = req.user.id;
        const connection = await this.userConnectionService.createConnection(userId, body.targetUserId, body.type, body.message);
        return {
            success: true,
            connection: {
                id: connection.id,
                status: connection.status,
                createdAt: connection.createdAt,
            },
        };
    }
    async acceptConnection(req, connectionId) {
        const userId = req.user.id;
        const connection = await this.userConnectionService.acceptConnection(connectionId, userId);
        return {
            success: true,
            connection: {
                id: connection.id,
                status: connection.status,
                acceptedAt: connection.acceptedAt,
            },
        };
    }
    async rejectConnection(req, connectionId) {
        const userId = req.user.id;
        await this.userConnectionService.rejectConnection(connectionId, userId);
        return {
            success: true,
            message: 'Connection request rejected',
        };
    }
    async createInvitation(req, inviteDto) {
        const userId = req.user.id;
        const invitation = await this.invitationsService.create(userId, inviteDto);
        return {
            success: true,
            invitation: {
                id: invitation.id,
                email: invitation.email,
                status: invitation.status,
                kind: invitation.kind,
                expiresAt: invitation.expiresAt,
                createdAt: invitation.createdAt,
            },
        };
    }
    async getUserInvitations(req) {
        const userId = req.user.id;
        const invitations = await this.invitationsService.getUserInvitations(userId);
        return { invitations };
    }
    async resendInvitation(req, invitationId) {
        const userId = req.user.id;
        const invitation = await this.invitationsService.resendInvitation(invitationId, userId);
        return {
            success: true,
            invitation: {
                id: invitation.id,
                email: invitation.email,
                expiresAt: invitation.expiresAt,
            },
        };
    }
    async cancelInvitation(req, invitationId) {
        const userId = req.user.id;
        await this.invitationsService.cancelInvitation(invitationId, userId);
        return {
            success: true,
            message: 'Invitation cancelled',
        };
    }
};
exports.UserSearchController = UserSearchController;
__decorate([
    (0, common_1.Post)('search'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, user_search_dto_1.UserSearchDto]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "searchUsers", null);
__decorate([
    (0, common_1.Get)('connections'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "getConnections", null);
__decorate([
    (0, common_1.Get)('connections/requests'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "getConnectionRequests", null);
__decorate([
    (0, common_1.Get)('connections/sent'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "getSentRequests", null);
__decorate([
    (0, common_1.Post)('connections'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "createConnection", null);
__decorate([
    (0, common_1.Post)('connections/:connectionId/accept'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('connectionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "acceptConnection", null);
__decorate([
    (0, common_1.Post)('connections/:connectionId/reject'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('connectionId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "rejectConnection", null);
__decorate([
    (0, common_1.Post)('invitations'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, user_search_dto_1.InviteUserDto]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "createInvitation", null);
__decorate([
    (0, common_1.Get)('invitations'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "getUserInvitations", null);
__decorate([
    (0, common_1.Post)('invitations/:invitationId/resend'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('invitationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "resendInvitation", null);
__decorate([
    (0, common_1.Post)('invitations/:invitationId/cancel'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('invitationId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], UserSearchController.prototype, "cancelInvitation", null);
exports.UserSearchController = UserSearchController = __decorate([
    (0, common_1.Controller)('users'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [user_search_service_1.UserSearchService,
        user_connection_service_1.UserConnectionService,
        invitations_service_1.InvitationsService])
], UserSearchController);
//# sourceMappingURL=user-search.controller.js.map