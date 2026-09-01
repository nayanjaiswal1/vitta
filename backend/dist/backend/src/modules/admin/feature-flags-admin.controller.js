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
exports.FeatureFlagsAdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
const dynamic_feature_access_service_1 = require("../../common/services/dynamic-feature-access.service");
const feature_flag_dto_1 = require("./dto/feature-flag.dto");
let FeatureFlagsAdminController = class FeatureFlagsAdminController {
    constructor(featureService) {
        this.featureService = featureService;
    }
    async getAllFeatures() {
        return this.featureService.getAllFeatures();
    }
    async getFeatureStats() {
        return this.featureService.getFeatureStats();
    }
    async getCategories() {
        return this.featureService.getCategories();
    }
    async getFeaturesByCategory(category) {
        return this.featureService.getFeaturesByCategory(category);
    }
    async createFeature(createDto) {
        return this.featureService.createFeature(createDto);
    }
    async updateFeature(id, updateDto) {
        return this.featureService.updateFeature(id, updateDto);
    }
    async deleteFeature(id) {
        await this.featureService.deleteFeature(id);
        return { message: 'Feature flag deleted successfully' };
    }
    async refreshCache() {
        await this.featureService.refreshCache();
        return { message: 'Feature cache refreshed' };
    }
    async getUserOverrides(userId) {
        return this.featureService.getUserOverrides(userId);
    }
    async getUserFeatures(userId) {
        return this.featureService.getUserFeatures(userId);
    }
    async setUserOverride(adminId, userId, overrideDto) {
        return this.featureService.setUserOverride(userId, overrideDto.featureKey, overrideDto.isEnabled, adminId, overrideDto.reason, overrideDto.expiresAt);
    }
    async batchSetUserOverrides(adminId, userId, batchDto) {
        await this.featureService.batchSetUserOverrides(userId, batchDto.overrides, adminId, batchDto.reason);
        return { message: 'Overrides updated successfully' };
    }
    async removeUserOverride(userId, featureKey) {
        await this.featureService.removeUserOverride(userId, featureKey);
        return { message: 'Override removed successfully' };
    }
    async clearUserCache(userId) {
        this.featureService.clearUserCache(userId);
        return { message: 'User cache cleared' };
    }
    async checkFeatureAccess(userId, featureKey) {
        const hasAccess = await this.featureService.hasFeature(userId, featureKey);
        return { userId, featureKey, hasAccess };
    }
    async batchCheckFeatureAccess(userId, body) {
        const results = await this.featureService.hasFeatures(userId, body.featureKeys);
        return { userId, results };
    }
};
exports.FeatureFlagsAdminController = FeatureFlagsAdminController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all feature flags' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns all feature flags' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getAllFeatures", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get feature flag statistics' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns feature statistics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getFeatureStats", null);
__decorate([
    (0, common_1.Get)('categories'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all feature categories' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of categories' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getCategories", null);
__decorate([
    (0, common_1.Get)('category/:category'),
    (0, swagger_1.ApiOperation)({ summary: 'Get features by category' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns features in category' }),
    __param(0, (0, common_1.Param)('category')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getFeaturesByCategory", null);
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new feature flag' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Feature flag created' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [feature_flag_dto_1.CreateFeatureFlagDto]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "createFeature", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a feature flag' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Feature flag updated' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, feature_flag_dto_1.UpdateFeatureFlagDto]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "updateFeature", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a feature flag' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Feature flag deleted' }),
    __param(0, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "deleteFeature", null);
__decorate([
    (0, common_1.Post)('refresh-cache'),
    (0, swagger_1.ApiOperation)({ summary: 'Manually refresh feature cache' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Cache refreshed' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "refreshCache", null);
__decorate([
    (0, common_1.Get)('user/:userId/overrides'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all feature overrides for a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns user overrides' }),
    __param(0, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getUserOverrides", null);
__decorate([
    (0, common_1.Get)('user/:userId/features'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all features available to a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns user features' }),
    __param(0, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "getUserFeatures", null);
__decorate([
    (0, common_1.Post)('user/:userId/override'),
    (0, swagger_1.ApiOperation)({ summary: 'Set a feature override for a user' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Override created' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, feature_flag_dto_1.SetUserOverrideDto]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "setUserOverride", null);
__decorate([
    (0, common_1.Post)('user/:userId/batch-override'),
    (0, swagger_1.ApiOperation)({ summary: 'Batch update feature overrides for a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Overrides updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, feature_flag_dto_1.BatchUserOverrideDto]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "batchSetUserOverrides", null);
__decorate([
    (0, common_1.Delete)('user/:userId/override/:featureKey'),
    (0, swagger_1.ApiOperation)({ summary: 'Remove a feature override for a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Override removed' }),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Param)('featureKey')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "removeUserOverride", null);
__decorate([
    (0, common_1.Post)('user/:userId/clear-cache'),
    (0, swagger_1.ApiOperation)({ summary: 'Clear feature cache for a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Cache cleared' }),
    __param(0, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "clearUserCache", null);
__decorate([
    (0, common_1.Get)('check/:userId/:featureKey'),
    (0, swagger_1.ApiOperation)({ summary: 'Check if user has access to a feature' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns access status' }),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Param)('featureKey')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "checkFeatureAccess", null);
__decorate([
    (0, common_1.Post)('check/:userId/batch'),
    (0, swagger_1.ApiOperation)({ summary: 'Check multiple features for a user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns access status for all' }),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], FeatureFlagsAdminController.prototype, "batchCheckFeatureAccess", null);
exports.FeatureFlagsAdminController = FeatureFlagsAdminController = __decorate([
    (0, swagger_1.ApiTags)('Admin - Feature Flags'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, common_1.Controller)('admin/feature-flags'),
    __metadata("design:paramtypes", [dynamic_feature_access_service_1.DynamicFeatureAccessService])
], FeatureFlagsAdminController);
//# sourceMappingURL=feature-flags-admin.controller.js.map