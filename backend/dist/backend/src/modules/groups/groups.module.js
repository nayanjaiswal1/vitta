"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GroupsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const groups_service_1 = require("./groups.service");
const group_comments_service_1 = require("./group-comments.service");
const recurring_group_transactions_service_1 = require("./recurring-group-transactions.service");
const group_budgets_service_1 = require("./group-budgets.service");
const groups_controller_1 = require("./groups.controller");
const entities_1 = require("../../database/entities");
const GroupComment = entities_1.LedgerComment;
const RecurringGroupTransaction = entities_1.RecurrenceRule;
const notifications_module_1 = require("../notifications/notifications.module");
const transactions_module_1 = require("../transactions/transactions.module");
let GroupsModule = class GroupsModule {
};
exports.GroupsModule = GroupsModule;
exports.GroupsModule = GroupsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.LedgerGroup,
                entities_1.LedgerGroupMember,
                entities_1.LedgerEntry,
                entities_1.LedgerEntrySplit,
                entities_1.LedgerSplitLineItem,
                GroupComment,
                RecurringGroupTransaction,
                entities_1.Budget,
                entities_1.Transaction,
                entities_1.TransactionLineItem,
            ]),
            notifications_module_1.NotificationsModule,
            (0, common_1.forwardRef)(() => transactions_module_1.TransactionsModule),
        ],
        controllers: [groups_controller_1.GroupsController],
        providers: [
            groups_service_1.GroupsService,
            group_comments_service_1.GroupCommentsService,
            recurring_group_transactions_service_1.RecurringGroupTransactionsService,
            group_budgets_service_1.GroupBudgetsService,
        ],
        exports: [
            groups_service_1.GroupsService,
            group_comments_service_1.GroupCommentsService,
            recurring_group_transactions_service_1.RecurringGroupTransactionsService,
            group_budgets_service_1.GroupBudgetsService,
        ],
    })
], GroupsModule);
//# sourceMappingURL=groups.module.js.map