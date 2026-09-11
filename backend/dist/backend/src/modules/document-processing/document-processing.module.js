"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DocumentProcessingModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const document_processing_controller_1 = require("./document-processing.controller");
const document_processing_service_1 = require("./document-processing.service");
const document_processing_processor_1 = require("./document-processing.processor");
const entities_1 = require("../../database/entities");
const document_processing_response_entity_1 = require("../../database/entities/document-processing-response.entity");
const document_processing_review_entity_1 = require("../../database/entities/document-processing-review.entity");
const bank_statement_training_data_entity_1 = require("../../database/entities/bank-statement-training-data.entity");
const entities_2 = require("../../database/entities");
const ai_module_1 = require("../ai/ai.module");
const import_module_1 = require("../import/import.module");
const accounts_module_1 = require("../accounts/accounts.module");
const transactions_module_1 = require("../transactions/transactions.module");
const job_monitor_module_1 = require("../job-monitor/job-monitor.module");
let DocumentProcessingModule = class DocumentProcessingModule {
};
exports.DocumentProcessingModule = DocumentProcessingModule;
exports.DocumentProcessingModule = DocumentProcessingModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.DocumentProcessingRequest,
                document_processing_response_entity_1.DocumentProcessingResponse,
                document_processing_review_entity_1.DocumentProcessingReview,
                bank_statement_training_data_entity_1.BankStatementTrainingData,
                entities_2.User,
                entities_2.Account,
            ]),
            bull_1.BullModule.registerQueue({
                name: 'statement-processing',
                defaultJobOptions: {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000,
                    },
                    removeOnComplete: 100,
                    removeOnFail: 200,
                },
            }),
            ai_module_1.AiModule,
            import_module_1.ImportModule,
            accounts_module_1.AccountsModule,
            (0, common_1.forwardRef)(() => transactions_module_1.TransactionsModule),
            job_monitor_module_1.JobMonitorModule,
        ],
        controllers: [document_processing_controller_1.DocumentProcessingController],
        providers: [document_processing_service_1.DocumentProcessingService, document_processing_processor_1.DocumentProcessingProcessor],
        exports: [document_processing_service_1.DocumentProcessingService],
    })
], DocumentProcessingModule);
//# sourceMappingURL=document-processing.module.js.map