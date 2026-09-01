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
Object.defineProperty(exports, "__esModule", { value: true });
exports.BankStatementTrainingData = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const transformers_1 = require("../common/transformers");
const document_processing_request_entity_1 = require("./document-processing-request.entity");
const user_entity_1 = require("./user.entity");
let BankStatementTrainingData = class BankStatementTrainingData extends base_entity_1.BaseEntity {
};
exports.BankStatementTrainingData = BankStatementTrainingData;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], BankStatementTrainingData.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'document_request_id' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "documentRequestId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => document_processing_request_entity_1.DocumentProcessingRequest, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'document_request_id' }),
    __metadata("design:type", document_processing_request_entity_1.DocumentProcessingRequest)
], BankStatementTrainingData.prototype, "documentRequest", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        name: 'raw_pdf_text_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "rawPdfText", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'extracted_tables' }),
    __metadata("design:type", Object)
], BankStatementTrainingData.prototype, "extractedTables", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'pdf_metadata' }),
    __metadata("design:type", Object)
], BankStatementTrainingData.prototype, "pdfMetadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, nullable: true, name: 'extraction_method' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "extractionMethod", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'ai_extracted_data_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "aiExtractedData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 5, scale: 4, nullable: true, name: 'ai_confidence' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "aiConfidence", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'user_corrected_data_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "userCorrectedData", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'corrected_fields',
    }),
    __metadata("design:type", Array)
], BankStatementTrainingData.prototype, "correctedFields", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'was_edited' }),
    __metadata("design:type", Boolean)
], BankStatementTrainingData.prototype, "wasEdited", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'edited_at' }),
    __metadata("design:type", Date)
], BankStatementTrainingData.prototype, "editedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'bank_name' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "bankName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, nullable: true, name: 'statement_format' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "statementFormat", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'statement_start_date' }),
    __metadata("design:type", Date)
], BankStatementTrainingData.prototype, "statementStartDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', nullable: true, name: 'statement_end_date' }),
    __metadata("design:type", Date)
], BankStatementTrainingData.prototype, "statementEndDate", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'account_number_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "accountNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'extended_metadata_encrypted',
        transformer: transformers_1.encryptedTransformer,
        comment: 'Encrypted JSON containing PII (account holder name, address, tax ID, etc.)',
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "extendedMetadata", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 5, scale: 4, default: 0, name: 'overall_confidence' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "overallConfidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_valid_for_training' }),
    __metadata("design:type", Boolean)
], BankStatementTrainingData.prototype, "isValidForTraining", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 5, scale: 2, default: 1, name: 'training_weight' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "trainingWeight", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, nullable: true, name: 'quality_level' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "qualityLevel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'processing_time_ms' }),
    __metadata("design:type", Number)
], BankStatementTrainingData.prototype, "processingTimeMs", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'tokens_used' }),
    __metadata("design:type", Number)
], BankStatementTrainingData.prototype, "tokensUsed", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0, comment: 'Processing cost in USD-equivalent' }),
    __metadata("design:type", Number)
], BankStatementTrainingData.prototype, "processingCost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'user_consented_to_training' }),
    __metadata("design:type", Boolean)
], BankStatementTrainingData.prototype, "userConsentedToTraining", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'data_anonymized' }),
    __metadata("design:type", Boolean)
], BankStatementTrainingData.prototype, "dataAnonymized", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'transaction_count' }),
    __metadata("design:type", Number)
], BankStatementTrainingData.prototype, "transactionCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'correct_transaction_count' }),
    __metadata("design:type", Number)
], BankStatementTrainingData.prototype, "correctTransactionCount", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'numeric',
        precision: 5,
        scale: 4,
        nullable: true,
        name: 'extraction_accuracy',
    }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "extractionAccuracy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'extraction_errors' }),
    __metadata("design:type", Array)
], BankStatementTrainingData.prototype, "extractionErrors", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'parser_notes' }),
    __metadata("design:type", String)
], BankStatementTrainingData.prototype, "parserNotes", void 0);
exports.BankStatementTrainingData = BankStatementTrainingData = __decorate([
    (0, typeorm_1.Entity)({ name: 'bank_statement_training_data' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['documentRequestId']),
    (0, typeorm_1.Check)(`"ai_confidence" IS NULL OR ("ai_confidence" BETWEEN 0 AND 1)`),
    (0, typeorm_1.Check)(`"overall_confidence" BETWEEN 0 AND 1`),
    (0, typeorm_1.Check)(`"extraction_accuracy" IS NULL OR ("extraction_accuracy" BETWEEN 0 AND 1)`),
    (0, typeorm_1.Check)(`"training_weight" >= 0`),
    (0, typeorm_1.Check)(`"processing_cost" >= 0`)
], BankStatementTrainingData);
//# sourceMappingURL=bank-statement-training-data.entity.js.map