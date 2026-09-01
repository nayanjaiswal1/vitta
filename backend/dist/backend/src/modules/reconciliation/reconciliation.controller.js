"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReconciliationController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const reconciliation_service_1 = require("./reconciliation.service");
const dto_1 = require("./dto");
let ReconciliationController = class ReconciliationController {
    constructor(reconciliationService) {
        this.reconciliationService = reconciliationService;
    }
    async startReconciliation(req, dto) {
        return this.reconciliationService.startReconciliation(req.user.userId, dto);
    }
    async uploadStatement(req, reconciliationId, dto) {
        void dto;
        throw new (await Promise.resolve().then(() => __importStar(require('@nestjs/common')))).BadRequestException('Not implemented');
    }
    async getReconciliation(req, reconciliationId) {
        return this.reconciliationService.getReconciliation(req.user.userId, reconciliationId);
    }
    async matchTransaction(req, reconciliationId, dto) {
        return this.reconciliationService.matchTransaction(req.user.userId, reconciliationId, dto);
    }
    async unmatchTransaction(req, reconciliationId, dto) {
        return this.reconciliationService.unmatchTransaction(req.user.userId, reconciliationId, dto);
    }
    async completeReconciliation(req, reconciliationId, dto) {
        return this.reconciliationService.completeReconciliation(req.user.userId, reconciliationId, dto);
    }
    async cancelReconciliation(req, reconciliationId) {
        return this.reconciliationService.cancelReconciliation(req.user.userId, reconciliationId);
    }
    async getReconciliationHistory(req, accountId) {
        return this.reconciliationService.getReconciliationHistory(req.user.userId, accountId);
    }
    async adjustBalance(req, reconciliationId, dto) {
        void dto;
        throw new (await Promise.resolve().then(() => __importStar(require('@nestjs/common')))).BadRequestException('Not implemented');
    }
};
exports.ReconciliationController = ReconciliationController;
__decorate([
    (0, common_1.Post)('start'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, dto_1.StartReconciliationDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "startReconciliation", null);
__decorate([
    (0, common_1.Post)(':id/upload-statement'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.UploadStatementDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "uploadStatement", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "getReconciliation", null);
__decorate([
    (0, common_1.Post)(':id/match'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.MatchTransactionDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "matchTransaction", null);
__decorate([
    (0, common_1.Post)(':id/unmatch'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.UnmatchTransactionDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "unmatchTransaction", null);
__decorate([
    (0, common_1.Post)(':id/complete'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.CompleteReconciliationDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "completeReconciliation", null);
__decorate([
    (0, common_1.Delete)(':id/cancel'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "cancelReconciliation", null);
__decorate([
    (0, common_1.Get)('history/:accountId'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('accountId')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "getReconciliationHistory", null);
__decorate([
    (0, common_1.Post)(':id/adjust-balance'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, dto_1.AdjustBalanceDto]),
    __metadata("design:returntype", Promise)
], ReconciliationController.prototype, "adjustBalance", null);
exports.ReconciliationController = ReconciliationController = __decorate([
    (0, common_1.Controller)('reconciliations'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [reconciliation_service_1.ReconciliationService])
], ReconciliationController);
//# sourceMappingURL=reconciliation.controller.js.map