"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SharedExpensesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const shared_expenses_controller_1 = require("./shared-expenses.controller");
const shared_expenses_service_1 = require("./shared-expenses.service");
const entities_1 = require("../../database/entities");
const transactions_module_1 = require("../transactions/transactions.module");
let SharedExpensesModule = class SharedExpensesModule {
};
exports.SharedExpensesModule = SharedExpensesModule;
exports.SharedExpensesModule = SharedExpensesModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.LedgerGroup, entities_1.LedgerGroupMember, entities_1.LedgerEntry]),
            transactions_module_1.TransactionsModule,
        ],
        controllers: [shared_expenses_controller_1.SharedExpensesController],
        providers: [shared_expenses_service_1.SharedExpensesService],
        exports: [shared_expenses_service_1.SharedExpensesService],
    })
], SharedExpensesModule);
//# sourceMappingURL=shared-expenses.module.js.map