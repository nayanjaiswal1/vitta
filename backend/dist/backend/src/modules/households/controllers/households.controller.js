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
exports.HouseholdsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const household_member_guard_1 = require("../guards/household-member.guard");
const household_admin_guard_1 = require("../guards/household-admin.guard");
const household_service_1 = require("../services/household.service");
const spending_limit_service_1 = require("../services/spending-limit.service");
const allowance_service_1 = require("../services/allowance.service");
const privacy_service_1 = require("../services/privacy.service");
const create_household_dto_1 = require("../dto/create-household.dto");
const update_household_dto_1 = require("../dto/update-household.dto");
const create_allowance_dto_1 = require("../dto/create-allowance.dto");
const update_allowance_dto_1 = require("../dto/update-allowance.dto");
const create_privacy_rule_dto_1 = require("../dto/create-privacy-rule.dto");
const household_membership_entity_1 = require("../entities/household-membership.entity");
let HouseholdsController = class HouseholdsController {
    constructor(householdService, spendingLimitService, allowanceService, privacyService) {
        this.householdService = householdService;
        this.spendingLimitService = spendingLimitService;
        this.allowanceService = allowanceService;
        this.privacyService = privacyService;
    }
    async createHousehold(createHouseholdDto, req) {
        const userId = req.user.id;
        return this.householdService.create(createHouseholdDto, userId);
    }
    async listHouseholds(req) {
        const userId = req.user.id;
        return this.householdService.findAll(userId);
    }
    async getHousehold(id, req) {
        const userId = req.user.id;
        return this.householdService.findOne(id, userId);
    }
    async updateHousehold(id, updateHouseholdDto, req) {
        const userId = req.user.id;
        return this.householdService.update(id, userId, updateHouseholdDto);
    }
    async deleteHousehold(id, req) {
        const membership = req.membership;
        if (membership.role !== household_membership_entity_1.HouseholdRole.OWNER) {
            throw new common_1.ForbiddenException('Only the household owner can delete the household');
        }
        const userId = req.user.id;
        await this.householdService.delete(id, userId);
        return { message: 'Household deleted successfully' };
    }
    async transferOwnership(id, newOwnerId, req) {
        const membership = req.membership;
        if (membership.role !== household_membership_entity_1.HouseholdRole.OWNER) {
            throw new common_1.ForbiddenException('Only the household owner can transfer ownership');
        }
        const userId = req.user.id;
        return this.householdService.transferOwnership(id, userId, newOwnerId);
    }
    async getHouseholdSummary(id, req) {
        const userId = req.user.id;
        return this.householdService.getHouseholdSummary(id, userId);
    }
    async createAllowance(householdId, createDto, req) {
        const userId = req.user.id;
        return this.allowanceService.create(createDto, userId, householdId);
    }
    async listAllowances(householdId, req) {
        const userId = req.user.id;
        return this.allowanceService.findAll(householdId, userId);
    }
    async getAllowance(householdId, allowanceId, req) {
        const userId = req.user.id;
        const allowances = await this.allowanceService.findAll(householdId, userId);
        const allowance = allowances.find((a) => a.id === allowanceId);
        if (!allowance) {
            throw new common_1.ForbiddenException('Allowance not found');
        }
        return allowance;
    }
    async updateAllowance(householdId, allowanceId, updateDto, req) {
        const userId = req.user.id;
        return this.allowanceService.update(allowanceId, updateDto, userId, householdId);
    }
    async deleteAllowance(householdId, allowanceId, req) {
        const userId = req.user.id;
        await this.allowanceService.delete(allowanceId, userId, householdId);
        return { message: 'Allowance deleted successfully' };
    }
    async createPrivacyRule(householdId, createDto, req) {
        const userId = req.user.id;
        return this.privacyService.createOrUpdate(createDto, userId, householdId);
    }
};
exports.HouseholdsController = HouseholdsController;
__decorate([
    (0, common_1.Post)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new household' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Household created successfully' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid input' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_household_dto_1.CreateHouseholdDto, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "createHousehold", null);
__decorate([
    (0, common_1.Get)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiOperation)({ summary: "List user's households" }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Households retrieved successfully' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "listHouseholds", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get household details' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Household retrieved successfully' }),
    (0, swagger_1.ApiResponse)({ status: 404, description: 'Household not found' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "getHousehold", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Update household' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Household updated successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only admins can update household' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, update_household_dto_1.UpdateHouseholdDto, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "updateHousehold", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Delete household (owner only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Household deleted successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only the owner can delete household' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "deleteHousehold", null);
__decorate([
    (0, common_1.Post)(':id/transfer'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Transfer household ownership' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Ownership transferred successfully' }),
    (0, swagger_1.ApiResponse)({ status: 403, description: 'Only the owner can transfer ownership' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)('newOwnerId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "transferOwnership", null);
__decorate([
    (0, common_1.Get)(':id/summary'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get household financial summary' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Summary retrieved successfully' }),
    __param(0, (0, common_1.Param)('id', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "getHouseholdSummary", null);
__decorate([
    (0, common_1.Post)(':householdId/allowances'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Create allowance' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Allowance created successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_allowance_dto_1.CreateAllowanceDto, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "createAllowance", null);
__decorate([
    (0, common_1.Get)(':householdId/allowances'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'List allowances' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Allowances retrieved successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "listAllowances", null);
__decorate([
    (0, common_1.Get)(':householdId/allowances/:allowanceId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Get allowance details' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Allowance retrieved successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('allowanceId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "getAllowance", null);
__decorate([
    (0, common_1.Patch)(':householdId/allowances/:allowanceId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Update allowance' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Allowance updated successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('allowanceId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, update_allowance_dto_1.UpdateAllowanceDto, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "updateAllowance", null);
__decorate([
    (0, common_1.Delete)(':householdId/allowances/:allowanceId'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_admin_guard_1.HouseholdAdminGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Delete allowance' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Allowance deleted successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Param)('allowanceId', common_1.ParseUUIDPipe)),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "deleteAllowance", null);
__decorate([
    (0, common_1.Post)(':householdId/privacy-rules'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, household_member_guard_1.HouseholdMemberGuard),
    (0, swagger_1.ApiOperation)({ summary: 'Create privacy rule' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Privacy rule created successfully' }),
    __param(0, (0, common_1.Param)('householdId', common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_privacy_rule_dto_1.CreatePrivacyRuleDto, Object]),
    __metadata("design:returntype", Promise)
], HouseholdsController.prototype, "createPrivacyRule", null);
exports.HouseholdsController = HouseholdsController = __decorate([
    (0, swagger_1.ApiTags)('Households'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('households'),
    __metadata("design:paramtypes", [household_service_1.HouseholdService,
        spending_limit_service_1.SpendingLimitService,
        allowance_service_1.AllowanceService,
        privacy_service_1.PrivacyService])
], HouseholdsController);
//# sourceMappingURL=households.controller.js.map