"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BudgetsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const budgets_service_1 = require("./budgets.service");
const budgets_controller_1 = require("./budgets.controller");
const entities_1 = require("../../database/entities");
const notifications_module_1 = require("../notifications/notifications.module");
const subscriptions_module_1 = require("../subscriptions/subscriptions.module");
const audit_module_1 = require("../audit/audit.module");
const cache_service_1 = require("../../common/services/cache.service");
let BudgetsModule = class BudgetsModule {
};
exports.BudgetsModule = BudgetsModule;
exports.BudgetsModule = BudgetsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.Budget, entities_1.Transaction, entities_1.Category, entities_1.Account, entities_1.User]),
            notifications_module_1.NotificationsModule,
            subscriptions_module_1.SubscriptionsModule,
            audit_module_1.AuditModule,
        ],
        controllers: [budgets_controller_1.BudgetsController],
        providers: [budgets_service_1.BudgetsService, cache_service_1.CacheService],
        exports: [budgets_service_1.BudgetsService],
    })
], BudgetsModule);
//# sourceMappingURL=budgets.module.js.map