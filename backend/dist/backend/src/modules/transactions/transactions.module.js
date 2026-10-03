"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const transactions_service_1 = require("./transactions.service");
const transactions_controller_1 = require("./transactions.controller");
const statement_processing_controller_1 = require("./controllers/statement-processing.controller");
const bulk_import_controller_1 = require("./controllers/bulk-import.controller");
const file_upload_controller_1 = require("./controllers/file-upload.controller");
const transaction_patterns_controller_1 = require("./controllers/transaction-patterns.controller");
const transaction_suggestions_controller_1 = require("./controllers/transaction-suggestions.controller");
const transaction_import_service_1 = require("./transaction-import.service");
const transaction_pattern_service_1 = require("./transaction-pattern.service");
const transaction_collaboration_service_1 = require("./transaction-collaboration.service");
const transaction_document_ingestion_service_1 = require("./transaction-document-ingestion.service");
const transaction_jobs_processor_1 = require("./transaction-jobs.processor");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
const document_processing_response_entity_1 = require("../../database/entities/document-processing-response.entity");
const accounts_module_1 = require("../accounts/accounts.module");
const categories_module_1 = require("../categories/categories.module");
const ai_bulk_apply_service_1 = require("./ai-bulk-apply.service");
const audit_module_1 = require("../audit/audit.module");
const document_processing_module_1 = require("../document-processing/document-processing.module");
const groups_module_1 = require("../groups/groups.module");
let TransactionsModule = class TransactionsModule {
};
exports.TransactionsModule = TransactionsModule;
exports.TransactionsModule = TransactionsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.Transaction,
                entities_1.TransactionLineItem,
                entities_1.TransactionPattern,
                entities_1.Account,
                entities_1.Tag,
                entities_1.Category,
                entities_1.AuditLog,
                entities_1.LedgerEntry,
                entities_2.DocumentProcessingRequest,
                document_processing_response_entity_1.DocumentProcessingResponse,
                entities_1.ChangeSet,
            ]),
            bull_1.BullModule.registerQueue({
                name: transaction_jobs_processor_1.TRANSACTION_JOBS_QUEUE,
                defaultJobOptions: {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 2000,
                    },
                    removeOnComplete: true,
                    removeOnFail: false,
                },
            }, {
                name: 'statement-processing',
                defaultJobOptions: {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000,
                    },
                    removeOnComplete: 100,
                    removeOnFail: false,
                },
            }),
            accounts_module_1.AccountsModule,
            categories_module_1.CategoriesModule,
            audit_module_1.AuditModule,
            (0, common_1.forwardRef)(() => document_processing_module_1.DocumentProcessingModule),
            (0, common_1.forwardRef)(() => groups_module_1.GroupsModule),
        ],
        controllers: [
            transactions_controller_1.TransactionsController,
            statement_processing_controller_1.StatementProcessingController,
            bulk_import_controller_1.BulkImportController,
            file_upload_controller_1.FileUploadController,
            transaction_patterns_controller_1.TransactionPatternsController,
            transaction_suggestions_controller_1.TransactionSuggestionsController,
        ],
        providers: [
            transactions_service_1.TransactionsService,
            ai_bulk_apply_service_1.AiBulkApplyService,
            transaction_collaboration_service_1.TransactionCollaborationService,
            transaction_document_ingestion_service_1.TransactionDocumentIngestionService,
            transaction_import_service_1.TransactionImportService,
            transaction_pattern_service_1.TransactionPatternService,
            transaction_jobs_processor_1.TransactionJobsProcessor,
        ],
        exports: [
            transactions_service_1.TransactionsService,
            transaction_collaboration_service_1.TransactionCollaborationService,
            transaction_document_ingestion_service_1.TransactionDocumentIngestionService,
            transaction_import_service_1.TransactionImportService,
            transaction_pattern_service_1.TransactionPatternService,
        ],
    })
], TransactionsModule);
