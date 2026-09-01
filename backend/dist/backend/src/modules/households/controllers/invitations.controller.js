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
exports.InvitationsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const household_admin_guard_1 = require("../guards/household-admin.guard");
const invitation_service_1 = require("../services/invitation.service");
const create_invitation_dto_1 = require("../dto/create-invitation.dto");
let InvitationsController = class InvitationsController {
    constructor(invitationService) {
        this.invitationService = invitationService;
    }
    async createInvitation(householdId, createInvitationDto, req) {
        const invitedBy = req.user.id;
        return this.invitationService.create(createInvitationDto, invitedBy, householdId);
    }
    async listInvitations(householdId, req) {
        const userId = req.user.id;
        return this.invitationService.findAll(householdId, userId);
    }
    async acceptInvitation(token, req) {
        const userId = req.user.id;
        return this.invitationService.accept(token, userId);
    }
    async revokeInvitation(householdId, id, req) {
        const userId = req.user.id;
        await this.invitationService.revoke(id, userId, householdId);
        return { message: 'Invitation revoked successfully' };
    }
    async getInvitation(token) {
        return this.invitationService.findByToken(token);
    }
};
exports.InvitationsController = InvitationsController;
__decorate([
    (0, common_1.Post)('households/:householdId/invitations'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Create invitation' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Invitation created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can create invitations' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_invitation_dto_1.CreateInvitationDto, Object]),
    __metadata("design:returntype", Promise)
], InvitationsController.prototype, "createInvitation", null);
__decorate([
    (0, common_1.Get)('households/:householdId/invitations'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'List household invitations' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Invitations retrieved successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InvitationsController.prototype, "listInvitations", null);
__decorate([
    (0, common_1.Post)('invitations/:token/accept'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Accept invitation' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Invitation accepted successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid or expired invitation' }),
    __param(0, (0, common_1.Param)('token')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], InvitationsController.prototype, "acceptInvitation", null);
__decorate([
    (0, common_1.Delete)('households/:householdId/invitations/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Revoke invitation' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Invitation revoked successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can revoke invitations' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], InvitationsController.prototype, "revokeInvitation", null);
__decorate([
    (0, common_1.Get)('invitations/:token'),
    (0, swagger_1.ApiOperation)({ summary: 'Get invitation details (public)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Invitation details retrieved' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Invitation not found' }),
    __param(0, (0, common_1.Param)('token')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], InvitationsController.prototype, "getInvitation", null);
exports.InvitationsController = InvitationsController = __decorate([
    (0, swagger_1.ApiTags)('Household Invitations'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)(),
    __metadata("design:paramtypes", [invitation_service_1.InvitationService])
], InvitationsController);
//# sourceMappingURL=invitations.controller.js.map