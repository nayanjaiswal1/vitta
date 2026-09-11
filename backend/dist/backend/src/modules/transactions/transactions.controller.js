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
exports.TransactionsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const transactions_service_1 = require("./transactions.service");
const ai_service_1 = require("../ai/ai.service");
const groups_service_1 = require("../groups/groups.service");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const ownership_decorator_1 = require("../../common/decorators/ownership.decorator");
const entities_1 = require("../../database/entities");
const transaction_dto_1 = require("./dto/transaction.dto");
const record_transaction_settlement_dto_1 = require("./dto/record-transaction-settlement.dto");
const split_transaction_dto_1 = require("../groups/dto/split-transaction.dto");
let TransactionsController = class TransactionsController {
    constructor(transactionsService, aiService, groupsService) {
        this.transactionsService = transactionsService;
        this.aiService = aiService;
        this.groupsService = groupsService;
    }
    create(userId, createDto) {
        return this.transactionsService.create(userId, createDto);
    }
    findAll(userId, filters) {
        return this.transactionsService.findAll(userId, filters);
    }
    getStats(userId, query) {
        const startDate = new Date(query.startDate);
        const endDate = new Date(query.endDate);
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
            throw new common_1.BadRequestException('Invalid date format. Please use ISO date strings.');
        }
        if (endDate < startDate) {
            throw new common_1.BadRequestException('End date must be after start date');
        }
        return this.transactionsService.getStats(userId, startDate, endDate);
    }
    findOne(id, userId) {
        return this.transactionsService.findOne(id, userId);
    }
    getTransactionSource(id, userId) {
        return this.transactionsService.getTransactionSource(id, userId);
    }
    update(id, userId, updateDto) {
        return this.transactionsService.update(id, userId, updateDto);
    }
    remove(id, userId) {
        return this.transactionsService.remove(id, userId);
    }
    recordSettlement(id, userId, settlementDto) {
        return this.transactionsService.recordSettlement(id, userId, settlementDto);
    }
    generateAiName(id, userId) {
        return this.aiService.generateTransactionDisplayName(userId, id);
    }
    splitTransaction(id, userId, dto) {
        return this.groupsService.splitTransaction(userId, id, dto);
    }
    deleteSplit(id, userId) {
        return this.groupsService.deleteSplit(userId, id);
    }
};
exports.TransactionsController = TransactionsController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new transaction' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, transaction_dto_1.CreateTransactionDto]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all transactions with optional filters' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('stats'),
    (0, swagger_1.ApiOperation)({ summary: 'Get transaction statistics for a date range' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, transaction_dto_1.GetStatsDto]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "getStats", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Get a single transaction by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "findOne", null);
__decorate([
    (0, common_1.Get)(':id/source'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Get transaction source for navigation' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "getTransactionSource", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Update a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, transaction_dto_1.UpdateTransactionDto]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a transaction (soft delete)' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)(':id/settlements'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Record a settlement against a collaborative transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, record_transaction_settlement_dto_1.RecordTransactionSettlementDto]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "recordSettlement", null);
__decorate([
    (0, common_1.Post)(':id/ai-name'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Generate an AI display name + icon for a transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "generateAiName", null);
__decorate([
    (0, common_1.Post)(':id/split'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({
        summary: 'Split a transaction (whole-amount or itemized) with a group or one-to-one participant',
    }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, split_transaction_dto_1.SplitTransactionDto]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "splitTransaction", null);
__decorate([
    (0, common_1.Delete)(':id/split'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Undo a transaction split' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], TransactionsController.prototype, "deleteSplit", null);
exports.TransactionsController = TransactionsController = __decorate([
    (0, swagger_1.ApiTags)('Transactions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('transactions'),
    __param(2, (0, common_1.Inject)((0, common_1.forwardRef)(() => groups_service_1.GroupsService))),
    __metadata("design:paramtypes", [transactions_service_1.TransactionsService,
        ai_service_1.AiService,
        groups_service_1.GroupsService])
], TransactionsController);
//# sourceMappingURL=transactions.controller.js.map