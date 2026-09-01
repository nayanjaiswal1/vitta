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
exports.LendBorrowController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const lend_borrow_service_1 = require("./lend-borrow.service");
const lend_borrow_dto_1 = require("./dto/lend-borrow.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const LendBorrowStatus = { SETTLED: 'settled', PARTIAL: 'partial', PENDING: 'pending' };
const LendBorrowType = { LEND: 'lend', BORROW: 'borrow' };
let LendBorrowController = class LendBorrowController {
    constructor(lendBorrowService) {
        this.lendBorrowService = lendBorrowService;
    }
    create(userId, createDto) {
        return this.lendBorrowService.create(userId, createDto);
    }
    findAll(userId, status) {
        return this.lendBorrowService.findAll(userId, status);
    }
    getSummary(userId) {
        return this.lendBorrowService.getSummary(userId);
    }
    getUpcoming(userId) {
        return this.lendBorrowService.getUpcomingDue(userId);
    }
    getOverdue(userId) {
        return this.lendBorrowService.getOverdue(userId);
    }
    findByType(userId, type) {
        return this.lendBorrowService.findByType(userId, type);
    }
    findOne(id, userId) {
        return this.lendBorrowService.findOne(id, userId);
    }
    update(id, userId, updateDto) {
        return this.lendBorrowService.update(id, userId, updateDto);
    }
    remove(id, userId) {
        return this.lendBorrowService.remove(id, userId);
    }
    recordPayment(id, userId, paymentDto) {
        return this.lendBorrowService.recordPayment(id, userId, paymentDto);
    }
    markAsSettled(id, userId) {
        return this.lendBorrowService.markAsSettled(id, userId);
    }
    convertToGroup(id, userId) {
        return this.lendBorrowService.convertToGroup(id, userId);
    }
};
exports.LendBorrowController = LendBorrowController;
__decorate([
    (0, common_1.Post)(),
    (0, swagger_1.ApiOperation)({ summary: 'Create a new lend/borrow record' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'Record created successfully' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, lend_borrow_dto_1.CreateLendBorrowDto]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get all lend/borrow records' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Query)('status')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('summary'),
    (0, swagger_1.ApiOperation)({ summary: 'Get lend/borrow summary' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns summary with totals and net position' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "getSummary", null);
__decorate([
    (0, common_1.Get)('upcoming'),
    (0, swagger_1.ApiOperation)({ summary: 'Get upcoming due payments' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "getUpcoming", null);
__decorate([
    (0, common_1.Get)('overdue'),
    (0, swagger_1.ApiOperation)({ summary: 'Get overdue payments' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "getOverdue", null);
__decorate([
    (0, common_1.Get)('type/:type'),
    (0, swagger_1.ApiOperation)({ summary: 'Get records by type (lend or borrow)' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Param)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "findByType", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Get a lend/borrow record by ID' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "findOne", null);
__decorate([
    (0, common_1.Patch)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Update a lend/borrow record' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, lend_borrow_dto_1.UpdateLendBorrowDto]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, swagger_1.ApiOperation)({ summary: 'Delete a lend/borrow record' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)(':id/payment'),
    (0, swagger_1.ApiOperation)({ summary: 'Record a payment' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Payment recorded, status updated' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, lend_borrow_dto_1.RecordPaymentDto]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "recordPayment", null);
__decorate([
    (0, common_1.Post)(':id/settle'),
    (0, swagger_1.ApiOperation)({ summary: 'Mark as fully settled' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Marked as settled' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "markAsSettled", null);
__decorate([
    (0, common_1.Post)(':id/convert-to-group'),
    (0, swagger_1.ApiOperation)({ summary: 'Convert lend/borrow record to a shared expense group' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Successfully converted to group' }),
    __param(0, (0, common_1.Param)('id')),
    __param(1, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], LendBorrowController.prototype, "convertToGroup", null);
exports.LendBorrowController = LendBorrowController = __decorate([
    (0, swagger_1.ApiTags)('Lend & Borrow'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('lend-borrow'),
    __metadata("design:paramtypes", [lend_borrow_service_1.LendBorrowService])
], LendBorrowController);
//# sourceMappingURL=lend-borrow.controller.js.map