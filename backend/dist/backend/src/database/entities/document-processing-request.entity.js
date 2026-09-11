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
exports.DocumentProcessingRequest = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const account_entity_1 = require("./account.entity");
const document_processing_response_entity_1 = require("./document-processing-response.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let DocumentProcessingRequest = class DocumentProcessingRequest extends base_entity_1.SoftDeletableEntity {
};
exports.DocumentProcessingRequest = DocumentProcessingRequest;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], DocumentProcessingRequest.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, name: 'file_name' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, name: 'original_file_name' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "originalFileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, name: 'file_path' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "filePath", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', name: 'file_size_bytes' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "fileSizeBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, name: 'mime_type' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "mimeType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'file_hash' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "fileHash", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.DocumentProcessingProvider,
        enumName: 'document_processing_provider',
    }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.DocumentProcessingStatus,
        default: enums_1.DocumentProcessingStatus.PENDING,
        enumName: 'document_processing_status',
    }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'account_id' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "accountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata("design:type", account_entity_1.Account)
], DocumentProcessingRequest.prototype, "account", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'request_payload' }),
    __metadata("design:type", Object)
], DocumentProcessingRequest.prototype, "requestPayload", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'original_request_id' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "originalRequestId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => DocumentProcessingRequest, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'original_request_id' }),
    __metadata("design:type", DocumentProcessingRequest)
], DocumentProcessingRequest.prototype, "originalRequest", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => DocumentProcessingRequest, (r) => r.originalRequest),
    __metadata("design:type", Array)
], DocumentProcessingRequest.prototype, "retryAttempts", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => document_processing_response_entity_1.DocumentProcessingResponse, (response) => response.request),
    __metadata("design:type", Array)
], DocumentProcessingRequest.prototype, "responses", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 0, name: 'retry_count' }),
    __metadata("design:type", Number)
], DocumentProcessingRequest.prototype, "retryCount", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'provider_history',
    }),
    __metadata("design:type", Array)
], DocumentProcessingRequest.prototype, "providerHistory", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'error_message' }),
    __metadata("design:type", String)
], DocumentProcessingRequest.prototype, "errorMessage", void 0);
exports.DocumentProcessingRequest = DocumentProcessingRequest = __decorate([
    (0, typeorm_1.Entity)({ name: 'document_processing_requests' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['provider', 'status']),
    (0, typeorm_1.Index)(['userId', 'fileHash']),
    (0, typeorm_1.Index)('ix_document_processing_requests__active', ['userId', 'createdAt'], {
        where: '"deleted_at" IS NULL',
    })
], DocumentProcessingRequest);
//# sourceMappingURL=document-processing-request.entity.js.map