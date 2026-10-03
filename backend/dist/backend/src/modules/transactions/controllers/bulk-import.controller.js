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
exports.BulkImportController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const transactions_service_1 = require("../transactions.service");
const ai_bulk_apply_service_1 = require("../ai-bulk-apply.service");
const transaction_import_service_1 = require("../transaction-import.service");
const jwt_auth_guard_1 = require("../../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../../common/decorators/current-user.decorator");
const bulk_import_transactions_dto_1 = require("../dto/bulk-import-transactions.dto");
const ownership_decorator_1 = require("../../../common/decorators/ownership.decorator");
const entities_1 = require("../../../database/entities");
const merge_transactions_dto_1 = require("../dto/merge-transactions.dto");
const transaction_dto_1 = require("../dto/transaction.dto");
let BulkImportController = class BulkImportController {
    constructor(transactionsService, transactionImportService, aiBulkApplyService) {
        this.transactionsService = transactionsService;
        this.transactionImportService = transactionImportService;
        this.aiBulkApplyService = aiBulkApplyService;
    }
    bulkDelete(userId, ids) {
        if (!Array.isArray(ids) || ids.length === 0) {
            throw new common_1.BadRequestException('ids must be a non-empty array');
        }
        return this.transactionsService.bulkRemove(userId, ids);
    }
    bulkApply(userId, dto) {
        if (!dto.updates?.length && !dto.deleteIds?.length && !dto.splits?.length) {
            throw new common_1.BadRequestException('Provide updates, deleteIds and/or splits');
        }
        return this.aiBulkApplyService.apply(userId, dto);
    }
    settleTrades(userId, dto) {
        return this.transactionsService.settleTrades(userId, dto);
    }
    async bulkImport(userId, dto) {
        return this.transactionImportService.bulkImport({
            userId,
            accountId: dto.accountId,
            importLogId: dto.importLogId,
            transactions: dto.transactions,
            createStatementTag: dto.createStatementTag,
            statementTagName: dto.statementTagName,
        });
    }
    mergeTransactions(primaryId, userId, dto) {
        return this.transactionsService.mergeTransactions(userId, primaryId, dto.duplicateIds);
    }
    unmergeTransaction(id, userId) {
        return this.transactionsService.unmergeTransaction(userId, id);
    }
    markAsNotDuplicate(id, userId, dto) {
        return this.transactionsService.markAsNotDuplicate(userId, id, dto.comparedWithId);
    }
    getMergedTransactions(id, userId) {
        return this.transactionsService.getMergedTransactions(userId, id);
    }
};
exports.BulkImportController = BulkImportController;
__decorate([
    (0, common_1.Post)('bulk-delete'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk delete transactions' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)('ids')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "bulkDelete", null);
__decorate([
    (0, common_1.Post)('bulk-apply'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk update and/or delete transactions in one call' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, transaction_dto_1.BulkApplyTransactionsDto]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "bulkApply", null);
__decorate([
    (0, common_1.Post)('settle-trades'),
    (0, swagger_1.ApiOperation)({
        summary: 'Turn trading rows into transfers with a trading account; optionally book the net P/L',
    }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, transaction_dto_1.SettleTradesDto]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "settleTrades", null);
__decorate([
    (0, common_1.Post)('bulk-import'),
    (0, swagger_1.ApiOperation)({ summary: 'Bulk import transactions from parsed statement' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, bulk_import_transactions_dto_1.BulkImportTransactionsDto]),
    __metadata("design:returntype", Promise)
], BulkImportController.prototype, "bulkImport", null);
__decorate([
    (0, common_1.Post)(':id/merge'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Merge duplicate transactions into a primary transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, merge_transactions_dto_1.MergeTransactionsDto]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "mergeTransactions", null);
__decorate([
    (0, common_1.Post)(':id/unmerge'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Unmerge a previously merged transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "unmergeTransaction", null);
__decorate([
    (0, common_1.Post)(':id/mark-not-duplicate'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Mark two transactions as not duplicates' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, merge_transactions_dto_1.MarkNotDuplicateDto]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "markAsNotDuplicate", null);
__decorate([
    (0, common_1.Get)(':id/merged'),
    (0, ownership_decorator_1.Ownership)(entities_1.Transaction),
    (0, swagger_1.ApiOperation)({ summary: 'Get transactions that were merged into this transaction' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], BulkImportController.prototype, "getMergedTransactions", null);
exports.BulkImportController = BulkImportController = __decorate([
    (0, swagger_1.ApiTags)('Bulk Operations'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('transactions'),
    __metadata("design:paramtypes", [transactions_service_1.TransactionsService,
        transaction_import_service_1.TransactionImportService,
        ai_bulk_apply_service_1.AiBulkApplyService])
], BulkImportController);
