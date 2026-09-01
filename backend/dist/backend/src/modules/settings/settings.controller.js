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
var SettingsController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SettingsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const user_settings_service_1 = require("./user-settings.service");
const settings_dto_1 = require("./dto/settings.dto");
let SettingsController = SettingsController_1 = class SettingsController {
    constructor(settingsService) {
        this.settingsService = settingsService;
        this.logger = new common_1.Logger(SettingsController_1.name);
    }
    async getSettings(req) {
        return this.settingsService.getSettings(req.user.userId);
    }
    async updateSettings(req, dto) {
        return this.settingsService.updateSettings(req.user.userId, dto);
    }
    async enableGmailIntegration(req) {
        return this.settingsService.enableGmailIntegration(req.user.userId);
    }
    async disableGmailIntegration(req) {
        return this.settingsService.disableGmailIntegration(req.user.userId);
    }
};
exports.SettingsController = SettingsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get user settings' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns user settings' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "getSettings", null);
__decorate([
    (0, common_1.Patch)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update user settings' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Settings updated successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, settings_dto_1.UpdateSettingsDto]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "updateSettings", null);
__decorate([
    (0, common_1.Post)('gmail/enable'),
    (0, swagger_1.ApiOperation)({ summary: 'Enable Gmail integration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Gmail integration enabled' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "enableGmailIntegration", null);
__decorate([
    (0, common_1.Post)('gmail/disable'),
    (0, swagger_1.ApiOperation)({ summary: 'Disable Gmail integration' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Gmail integration disabled' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SettingsController.prototype, "disableGmailIntegration", null);
exports.SettingsController = SettingsController = SettingsController_1 = __decorate([
    (0, swagger_1.ApiTags)('Settings'),
    (0, common_1.Controller)('settings'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    __metadata("design:paramtypes", [user_settings_service_1.UserSettingsService])
], SettingsController);
//# sourceMappingURL=settings.controller.js.map