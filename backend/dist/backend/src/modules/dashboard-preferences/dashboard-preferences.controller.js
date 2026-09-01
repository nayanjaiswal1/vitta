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
exports.DashboardPreferencesController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const dashboard_preferences_service_1 = require("./dashboard-preferences.service");
const update_preferences_dto_1 = require("./dto/update-preferences.dto");
let DashboardPreferencesController = class DashboardPreferencesController {
    constructor(dashboardPreferencesService) {
        this.dashboardPreferencesService = dashboardPreferencesService;
    }
    async getPreferences(req) {
        return this.dashboardPreferencesService.getPreferences(req.user.id);
    }
    async updatePreferences(req, dto) {
        return this.dashboardPreferencesService.updatePreferences(req.user.id, dto);
    }
    async resetToDefault(req) {
        return this.dashboardPreferencesService.resetToDefault(req.user.id);
    }
};
exports.DashboardPreferencesController = DashboardPreferencesController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get user dashboard preferences' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], DashboardPreferencesController.prototype, "getPreferences", null);
__decorate([
    (0, common_1.Put)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update user dashboard preferences' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, update_preferences_dto_1.UpdateDashboardPreferencesDto]),
    __metadata("design:returntype", Promise)
], DashboardPreferencesController.prototype, "updatePreferences", null);
__decorate([
    (0, common_1.Post)('reset'),
    (0, swagger_1.ApiOperation)({ summary: 'Reset dashboard preferences to default' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], DashboardPreferencesController.prototype, "resetToDefault", null);
exports.DashboardPreferencesController = DashboardPreferencesController = __decorate([
    (0, swagger_1.ApiTags)('Dashboard Preferences'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('dashboard/preferences'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [dashboard_preferences_service_1.DashboardPreferencesService])
], DashboardPreferencesController);
//# sourceMappingURL=dashboard-preferences.controller.js.map