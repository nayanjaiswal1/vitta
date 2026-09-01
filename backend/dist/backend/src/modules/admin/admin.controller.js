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
exports.AdminController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const admin_service_1 = require("./admin.service");
const admin_dashboard_service_1 = require("./admin-dashboard.service");
const admin_dto_1 = require("./dto/admin.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
let AdminController = class AdminController {
    constructor(adminService, dashboardService) {
        this.adminService = adminService;
        this.dashboardService = dashboardService;
    }
    getAllUsers(page, limit) {
        return this.adminService.getAllUsers(page, limit);
    }
    getUserDetails(userId) {
        return this.adminService.getUserDetails(userId);
    }
    updateUserRole(adminId, userId, updateDto) {
        return this.adminService.updateUserRole(adminId, userId, updateDto);
    }
    updateSubscription(userId, updateDto) {
        return this.adminService.updateSubscription(userId, updateDto);
    }
    suspendUser(adminId, userId, suspendDto) {
        return this.adminService.suspendUser(adminId, userId, suspendDto);
    }
    getSystemStats(days) {
        return this.adminService.getSystemStats(days);
    }
    getActivityLogs(limit) {
        return this.adminService.getActivityLogs(limit);
    }
    getPerformanceMetrics() {
        return this.adminService.getPerformanceMetrics();
    }
    getDashboardData() {
        return this.dashboardService.getDashboardData();
    }
    getSystemMetrics() {
        return this.dashboardService.getSystemMetrics();
    }
    getUserActivityMetrics(days) {
        return this.dashboardService.getUserActivityMetrics(days || 30);
    }
    getFeatureUsageAnalytics() {
        return this.dashboardService.getFeatureUsageAnalytics();
    }
    getDatabaseMetrics() {
        return this.dashboardService.getDatabaseMetrics();
    }
    getUserActivityHeatmap() {
        return this.dashboardService.getUserActivityHeatmap();
    }
    getErrorRateMetrics() {
        return this.dashboardService.getErrorRateMetrics();
    }
    getSystemSettings() {
        return this.adminService.getSystemSettings();
    }
    updateSystemSettings(settings) {
        return this.adminService.updateSystemSettings(settings);
    }
};
exports.AdminController = AdminController;
__decorate([
    (0, common_1.Get)('users'),
    (0, swagger_1.ApiOperation)({ summary: 'Get all users (Admin only)' }),
    (0, swagger_1.ApiQuery)({ name: 'page', required: false, type: Number }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns paginated user list' }),
    __param(0, (0, common_1.Query)('page')),
    __param(1, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getAllUsers", null);
__decorate([
    (0, common_1.Get)('users/:userId'),
    (0, swagger_1.ApiOperation)({ summary: 'Get user details (Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns user details with stats' }),
    __param(0, (0, common_1.Param)('userId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getUserDetails", null);
__decorate([
    (0, common_1.Patch)('users/:userId/role'),
    (0, swagger_1.ApiOperation)({ summary: 'Update user role (Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User role updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, admin_dto_1.UpdateUserRoleDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateUserRole", null);
__decorate([
    (0, common_1.Patch)('users/:userId/subscription'),
    (0, swagger_1.ApiOperation)({ summary: 'Update user subscription (Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Subscription updated' }),
    __param(0, (0, common_1.Param)('userId')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, admin_dto_1.UpdateSubscriptionDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSubscription", null);
__decorate([
    (0, common_1.Post)('users/:userId/suspend'),
    (0, swagger_1.ApiOperation)({ summary: 'Suspend/unsuspend user (Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User suspension status updated' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('userId')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, admin_dto_1.SuspendUserDto]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "suspendUser", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get system statistics (Admin only)' }),
    (0, swagger_1.ApiQuery)({ name: 'days', required: false, type: Number }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns system statistics' }),
    __param(0, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSystemStats", null);
__decorate([
    (0, common_1.Get)('activity-logs'),
    (0, swagger_1.ApiOperation)({ summary: 'Get activity logs (Admin only)' }),
    (0, swagger_1.ApiQuery)({ name: 'limit', required: false, type: Number }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns recent activities' }),
    __param(0, (0, common_1.Query)('limit')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getActivityLogs", null);
__decorate([
    (0, common_1.Get)('performance'),
    (0, swagger_1.ApiOperation)({ summary: 'Get performance metrics (Admin only)' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns performance metrics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getPerformanceMetrics", null);
__decorate([
    (0, common_1.Get)('dashboard'),
    (0, swagger_1.ApiOperation)({ summary: 'Get comprehensive dashboard data' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns all dashboard metrics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getDashboardData", null);
__decorate([
    (0, common_1.Get)('dashboard/system'),
    (0, swagger_1.ApiOperation)({ summary: 'Get system metrics (CPU, memory, uptime)' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSystemMetrics", null);
__decorate([
    (0, common_1.Get)('dashboard/user-activity'),
    (0, swagger_1.ApiOperation)({ summary: 'Get user activity metrics' }),
    (0, swagger_1.ApiQuery)({ name: 'days', required: false, type: Number }),
    __param(0, (0, common_1.Query)('days')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getUserActivityMetrics", null);
__decorate([
    (0, common_1.Get)('dashboard/feature-usage'),
    (0, swagger_1.ApiOperation)({ summary: 'Get feature usage analytics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getFeatureUsageAnalytics", null);
__decorate([
    (0, common_1.Get)('dashboard/database'),
    (0, swagger_1.ApiOperation)({ summary: 'Get database metrics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getDatabaseMetrics", null);
__decorate([
    (0, common_1.Get)('dashboard/heatmap'),
    (0, swagger_1.ApiOperation)({ summary: 'Get user activity heatmap' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getUserActivityHeatmap", null);
__decorate([
    (0, common_1.Get)('dashboard/errors'),
    (0, swagger_1.ApiOperation)({ summary: 'Get error rate metrics' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getErrorRateMetrics", null);
__decorate([
    (0, common_1.Get)('system-settings'),
    (0, swagger_1.ApiOperation)({ summary: 'Get system settings' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns system settings' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "getSystemSettings", null);
__decorate([
    (0, common_1.Patch)('system-settings'),
    (0, swagger_1.ApiOperation)({ summary: 'Update system settings' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'System settings updated' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AdminController.prototype, "updateSystemSettings", null);
exports.AdminController = AdminController = __decorate([
    (0, swagger_1.ApiTags)('Admin'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)(entities_1.UserRole.ADMIN),
    (0, common_1.Controller)('admin'),
    __metadata("design:paramtypes", [admin_service_1.AdminService,
        admin_dashboard_service_1.AdminDashboardService])
], AdminController);
//# sourceMappingURL=admin.controller.js.map