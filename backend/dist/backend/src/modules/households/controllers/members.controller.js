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
exports.MembersController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const household_member_guard_1 = require("../guards/household-member.guard");
const household_admin_guard_1 = require("../guards/household-admin.guard");
const membership_service_1 = require("../services/membership.service");
const update_member_dto_1 = require("../dto/update-member.dto");
let MembersController = class MembersController {
    constructor(membershipService) {
        this.membershipService = membershipService;
    }
    async listMembers(householdId, req) {
        const userId = req.user.id;
        return this.membershipService.findAll(householdId, userId);
    }
    async getMember(householdId, memberId, req) {
        const userId = req.user.id;
        return this.membershipService.findOne(householdId, memberId, userId);
    }
    async updateMember(householdId, memberId, updateMemberDto, req) {
        const userId = req.user.id;
        return this.membershipService.updateRole(householdId, memberId, userId, updateMemberDto);
    }
    async removeMember(householdId, memberId, req) {
        const userId = req.user.id;
        await this.membershipService.remove(householdId, memberId, userId);
        return { message: 'Member removed successfully' };
    }
    async leaveHousehold(householdId, req) {
        const userId = req.user.id;
        await this.membershipService.leave(householdId, userId);
        return { message: 'Left household successfully' };
    }
    async suspendMember(householdId, memberId, req) {
        const userId = req.user.id;
        return this.membershipService.suspend(householdId, memberId, userId, 'Suspended by admin');
    }
    async unsuspendMember(householdId, memberId, req) {
        const userId = req.user.id;
        return this.membershipService.unsuspend(householdId, memberId, userId);
    }
};
exports.MembersController = MembersController;
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'List household members' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Members retrieved successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "listMembers", null);
__decorate([
    (0, common_1.Get)(':memberId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get member details' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Member retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Member not found' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('memberId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "getMember", null);
__decorate([
    (0, common_1.Patch)(':memberId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Update member role' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Member updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can update members' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('memberId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_member_dto_1.UpdateMemberDto, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "updateMember", null);
__decorate([
    (0, common_1.Delete)(':memberId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Remove member from household' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Member removed successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can remove members' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('memberId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "removeMember", null);
__decorate([
    (0, common_1.Post)('leave'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Leave household' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Left household successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "leaveHousehold", null);
__decorate([
    (0, common_1.Patch)(':memberId/suspend'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Suspend member' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Member suspended successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can suspend members' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('memberId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "suspendMember", null);
__decorate([
    (0, common_1.Patch)(':memberId/unsuspend'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Unsuspend member' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Member unsuspended successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can unsuspend members' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('memberId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], MembersController.prototype, "unsuspendMember", null);
exports.MembersController = MembersController = __decorate([
    (0, swagger_1.ApiTags)('Household Members'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('households/:householdId/members'),
    __metadata("design:paramtypes", [membership_service_1.MembershipService])
], MembersController);
//# sourceMappingURL=members.controller.js.map