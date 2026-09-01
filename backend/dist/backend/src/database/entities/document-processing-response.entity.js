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
exports.DocumentProcessingResponse = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const document_processing_request_entity_1 = require("./document-processing-request.entity");
const user_entity_1 = require("./user.entity");
let DocumentProcessingResponse = class DocumentProcessingResponse extends base_entity_1.BaseEntity {
};
exports.DocumentProcessingResponse = DocumentProcessingResponse;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'request_id' }),
    __metadata("design:type", String)
], DocumentProcessingResponse.prototype, "requestId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => document_processing_request_entity_1.DocumentProcessingRequest, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'request_id' }),
    __metadata("design:type", document_processing_request_entity_1.DocumentProcessingRequest)
], DocumentProcessingResponse.prototype, "request", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.DocumentProcessingProvider,
        enumName: 'document_processing_provider',
    }),
    __metadata("design:type", String)
], DocumentProcessingResponse.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', name: 'response_payload' }),
    __metadata("design:type", Object)
], DocumentProcessingResponse.prototype, "responsePayload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', name: 'extracted_data' }),
    __metadata("design:type", Object)
], DocumentProcessingResponse.prototype, "extractedData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'document_summary' }),
    __metadata("design:type", Object)
], DocumentProcessingResponse.prototype, "documentSummary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'field_provenance' }),
    __metadata("design:type", Object)
], DocumentProcessingResponse.prototype, "fieldProvenance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'user_edited_data' }),
    __metadata("design:type", Object)
], DocumentProcessingResponse.prototype, "userEditedData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'was_edited' }),
    __metadata("design:type", Boolean)
], DocumentProcessingResponse.prototype, "wasEdited", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'edited_fields',
    }),
    __metadata("design:type", Array)
], DocumentProcessingResponse.prototype, "editedFields", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'edited_at' }),
    __metadata("design:type", Date)
], DocumentProcessingResponse.prototype, "editedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'edited_by_user_id' }),
    __metadata("design:type", String)
], DocumentProcessingResponse.prototype, "editedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'edited_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], DocumentProcessingResponse.prototype, "editedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'numeric',
        precision: 5,
        scale: 4,
        nullable: true,
        transformer: transformers_1.numericTransformer,
    }),
    __metadata("design:type", Number)
], DocumentProcessingResponse.prototype, "confidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'processing_time_ms' }),
    __metadata("design:type", Number)
], DocumentProcessingResponse.prototype, "processingTimeMs", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'tokens_used' }),
    __metadata("design:type", Number)
], DocumentProcessingResponse.prototype, "tokensUsed", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0, comment: 'AI processing cost in USD-equivalent' }),
    __metadata("design:type", Number)
], DocumentProcessingResponse.prototype, "processingCost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'review_required' }),
    __metadata("design:type", Boolean)
], DocumentProcessingResponse.prototype, "reviewRequired", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'error_message' }),
    __metadata("design:type", String)
], DocumentProcessingResponse.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'completed_at' }),
    __metadata("design:type", Date)
], DocumentProcessingResponse.prototype, "completedAt", void 0);
exports.DocumentProcessingResponse = DocumentProcessingResponse = __decorate([
    (0, typeorm_1.Entity)({ name: 'document_processing_responses' }),
    (0, typeorm_1.Index)(['requestId']),
    (0, typeorm_1.Index)(['provider', 'createdAt']),
    (0, typeorm_1.Check)(`"confidence" IS NULL OR ("confidence" BETWEEN 0 AND 1)`),
    (0, typeorm_1.Check)(`"processing_cost" >= 0`)
], DocumentProcessingResponse);
//# sourceMappingURL=document-processing-response.entity.js.map