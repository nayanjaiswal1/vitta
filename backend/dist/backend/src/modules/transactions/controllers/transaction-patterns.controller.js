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
exports.TransactionPatternsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const transaction_pattern_service_1 = require("../transaction-pattern.service");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../../common/decorators/current-user.decorator");
const ownership_decorator_1 = require("../../../common/decorators/ownership.decorator");
const entities_1 = require("../../../database/entities");
let TransactionPatternsController = class TransactionPatternsController {
    constructor(patternService) {
        this.patternService = patternService;
    }
    async getPatterns(userId, activeOnly) {
        return this.patternService.getUserPatterns(userId, activeOnly !== 'false');
    }
    async markPatternUsed(patternId, userId) {
        await this.patternService.markPatternUsed(patternId, userId);
        return { success: true };
    }
    async disablePattern(patternId, userId) {
        await this.patternService.disablePattern(patternId, userId);
        return { success: true };
    }
    async deletePattern(patternId, userId) {
        await this.patternService.deletePattern(patternId, userId);
        return { success: true };
    }
};
exports.TransactionPatternsController = TransactionPatternsController;
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all transaction patterns for the user' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('activeOnly')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], TransactionPatternsController.prototype, "getPatterns", null);
__decorate([
    (0, common_1.Post)(':patternId/use'),
    (0, ownership_decorator_1.Ownership)(entities_1.TransactionPattern, 'patternId'),
    (0, swagger_1.ApiOperation)({ summary: 'Mark a pattern as used (when user accepts suggestion)' }),
    __param(0, (0, common_1.Param)('patternId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], TransactionPatternsController.prototype, "markPatternUsed", null);
__decorate([
    (0, common_1.Post)(':patternId/disable'),
    (0, ownership_decorator_1.Ownership)(entities_1.TransactionPattern, 'patternId'),
    (0, swagger_1.ApiOperation)({ summary: 'Disable a pattern' }),
    __param(0, (0, common_1.Param)('patternId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], TransactionPatternsController.prototype, "disablePattern", null);
__decorate([
    (0, common_1.Delete)(':patternId'),
    (0, ownership_decorator_1.Ownership)(entities_1.TransactionPattern, 'patternId'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a pattern' }),
    __param(0, (0, common_1.Param)('patternId')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], TransactionPatternsController.prototype, "deletePattern", null);
exports.TransactionPatternsController = TransactionPatternsController = __decorate([
    (0, swagger_1.ApiTags)('Transaction Patterns'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('transactions/patterns'),
    __metadata("design:paramtypes", [transaction_pattern_service_1.TransactionPatternService])
], TransactionPatternsController);
//# sourceMappingURL=transaction-patterns.controller.js.map