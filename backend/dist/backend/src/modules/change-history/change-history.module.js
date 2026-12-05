"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChangeHistoryModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const entities_1 = require("../../database/entities");
const transactions_module_1 = require("../transactions/transactions.module");
const groups_module_1 = require("../groups/groups.module");
const change_history_controller_1 = require("./change-history.controller");
const change_history_service_1 = require("./change-history.service");
let ChangeHistoryModule = class ChangeHistoryModule {
};
exports.ChangeHistoryModule = ChangeHistoryModule;
exports.ChangeHistoryModule = ChangeHistoryModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.ChangeSet, entities_1.Account, entities_1.Transaction]),
            transactions_module_1.TransactionsModule,
            groups_module_1.GroupsModule,
        ],
        controllers: [change_history_controller_1.ChangeHistoryController],
        providers: [change_history_service_1.ChangeHistoryService],
        exports: [change_history_service_1.ChangeHistoryService],
    })
], ChangeHistoryModule);
