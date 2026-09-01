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
exports.DataQualityController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const data_quality_service_1 = require("./data-quality.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
class ValidateTransactionDto {
}
let DataQualityController = class DataQualityController {
    constructor(dataQualityService) {
        this.dataQualityService = dataQualityService;
    }
    getMetrics(userId) {
        return this.dataQualityService.getMetrics(userId);
    }
    getMetricsByCategory(userId) {
        return this.dataQualityService.getMetricsByCategory(userId);
    }
    async validateTransaction(dto) {
        return this.dataQualityService.validateTransactionWithCategory(dto);
    }
};
exports.DataQualityController = DataQualityController;
__decorate([
    (0, common_1.Get)('metrics'),
    (0, swagger_1.ApiOperation)({ summary: 'Get categorization metrics for the user' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DataQualityController.prototype, "getMetrics", null);
__decorate([
    (0, common_1.Get)('metrics/by-category'),
    (0, swagger_1.ApiOperation)({ summary: 'Get categorization metrics broken down by category' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DataQualityController.prototype, "getMetricsByCategory", null);
__decorate([
    (0, common_1.Post)('validate'),
    (0, swagger_1.ApiOperation)({ summary: 'Validate transaction data before import' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [ValidateTransactionDto]),
    __metadata("design:returntype", Promise)
], DataQualityController.prototype, "validateTransaction", null);
exports.DataQualityController = DataQualityController = __decorate([
    (0, swagger_1.ApiTags)('Data Quality'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('data-quality'),
    __metadata("design:paramtypes", [data_quality_service_1.DataQualityService])
], DataQualityController);
//# sourceMappingURL=data-quality.controller.js.map