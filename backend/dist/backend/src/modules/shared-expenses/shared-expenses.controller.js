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
exports.SharedExpensesController = void 0;
const common_1 = require("@nestjs/common");
const shared_expenses_service_1 = require("./shared-expenses.service");
const shared_expense_dto_1 = require("./dto/shared-expense.dto");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
let SharedExpensesController = class SharedExpensesController {
    constructor(sharedExpensesService) {
        this.sharedExpensesService = sharedExpensesService;
    }
    createPersonalDebt(req, dto) {
        return this.sharedExpensesService.createPersonalDebt(req.user.userId, dto);
    }
    createGroup(req, dto) {
        return this.sharedExpensesService.createGroupExpense(req.user.userId, dto);
    }
    findAll(req, isOneToOne, type) {
        const filters = {};
        if (isOneToOne !== undefined) {
            filters.isOneToOne = isOneToOne === 'true';
        }
        if (type) {
            filters.type = type;
        }
        return this.sharedExpensesService.findAll(req.user.userId, filters);
    }
    getConsolidatedDebts(req) {
        return this.sharedExpensesService.getConsolidatedDebts(req.user.userId);
    }
    findOne(req, id) {
        return this.sharedExpensesService.findOne(id, req.user.userId);
    }
    update(req, id, dto) {
        return this.sharedExpensesService.update(id, req.user.userId, dto);
    }
    remove(req, id) {
        return this.sharedExpensesService.remove(id, req.user.userId);
    }
    addTransaction(req, id, dto) {
        return this.sharedExpensesService.addTransaction(id, req.user.userId, dto);
    }
    async checkDuplicate(req, identifier) {
        const existing = await this.sharedExpensesService.findExistingOneToOne(req.user.userId, identifier);
        return { exists: !!existing, group: existing };
    }
};
exports.SharedExpensesController = SharedExpensesController;
__decorate([
    (0, common_1.Post)('personal-debt'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, shared_expense_dto_1.CreatePersonalDebtDto]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "createPersonalDebt", null);
__decorate([
    (0, common_1.Post)('group'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, shared_expense_dto_1.CreateGroupExpenseDto]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "createGroup", null);
__decorate([
    (0, common_1.Get)(),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('isOneToOne')),
    __param(2, (0, common_1.Query)('type')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "findAll", null);
__decorate([
    (0, common_1.Get)('consolidated-debts'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "getConsolidatedDebts", null);
__decorate([
    (0, common_1.Get)(':id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "findOne", null);
__decorate([
    (0, common_1.Put)(':id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, shared_expense_dto_1.UpdateSharedExpenseGroupDto]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "update", null);
__decorate([
    (0, common_1.Delete)(':id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "remove", null);
__decorate([
    (0, common_1.Post)(':id/transactions'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, shared_expense_dto_1.AddTransactionDto]),
    __metadata("design:returntype", void 0)
], SharedExpensesController.prototype, "addTransaction", null);
__decorate([
    (0, common_1.Get)(':id/check-duplicate'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Query)('identifier')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], SharedExpensesController.prototype, "checkDuplicate", null);
exports.SharedExpensesController = SharedExpensesController = __decorate([
    (0, common_1.Controller)('shared-expenses'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [shared_expenses_service_1.SharedExpensesService])
], SharedExpensesController);
//# sourceMappingURL=shared-expenses.controller.js.map