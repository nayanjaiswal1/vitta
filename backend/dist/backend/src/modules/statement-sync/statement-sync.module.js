"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementSyncModule = void 0;
const common_1 = require("@nestjs/common");
const bull_1 = require("@nestjs/bull");
const typeorm_1 = require("@nestjs/typeorm");
const entities_1 = require("../../database/entities");
const accounts_module_1 = require("../accounts/accounts.module");
const transactions_module_1 = require("../transactions/transactions.module");
const change_history_module_1 = require("../change-history/change-history.module");
const statement_sync_controller_1 = require("./statement-sync.controller");
const statement_sync_service_1 = require("./statement-sync.service");
const statement_uploads_service_1 = require("./statement-uploads.service");
const ai_module_1 = require("../ai/ai.module");
const import_module_1 = require("../import/import.module");
const groups_module_1 = require("../groups/groups.module");
const job_monitor_module_1 = require("../job-monitor/job-monitor.module");
const statement_sync_processor_1 = require("./statement-sync.processor");
let StatementSyncModule = class StatementSyncModule {
};
exports.StatementSyncModule = StatementSyncModule;
exports.StatementSyncModule = StatementSyncModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.Account, entities_1.Transaction, entities_1.DocumentUpload, entities_1.User, entities_1.UserSetting]),
            ai_module_1.AiModule,
            import_module_1.ImportModule,
            accounts_module_1.AccountsModule,
            transactions_module_1.TransactionsModule,
            change_history_module_1.ChangeHistoryModule,
            groups_module_1.GroupsModule,
            job_monitor_module_1.JobMonitorModule,
            bull_1.BullModule.registerQueue({
                name: statement_sync_processor_1.STATEMENT_SYNC_QUEUE,
                defaultJobOptions: { attempts: 1, removeOnComplete: 100, removeOnFail: 200 },
            }),
        ],
        controllers: [statement_sync_controller_1.StatementSyncController],
        providers: [statement_sync_service_1.StatementSyncService, statement_uploads_service_1.StatementUploadsService, statement_sync_processor_1.StatementSyncProcessor],
    })
], StatementSyncModule);
