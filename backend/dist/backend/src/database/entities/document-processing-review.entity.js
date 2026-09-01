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
exports.DocumentProcessingReview = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const document_processing_request_entity_1 = require("./document-processing-request.entity");
const document_processing_response_entity_1 = require("./document-processing-response.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let DocumentProcessingReview = class DocumentProcessingReview extends base_entity_1.BaseEntity {
};
exports.DocumentProcessingReview = DocumentProcessingReview;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'request_id' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "requestId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => document_processing_request_entity_1.DocumentProcessingRequest, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'request_id' }),
    __metadata("design:type", document_processing_request_entity_1.DocumentProcessingRequest)
], DocumentProcessingReview.prototype, "request", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'response_id' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "responseId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => document_processing_response_entity_1.DocumentProcessingResponse, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'response_id' }),
    __metadata("design:type", document_processing_response_entity_1.DocumentProcessingResponse)
], DocumentProcessingReview.prototype, "response", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], DocumentProcessingReview.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.DocumentReviewStatus,
        default: enums_1.DocumentReviewStatus.PENDING,
        enumName: 'document_review_status',
    }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "reason", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 32, nullable: true }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "priority", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'resolution_notes' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "resolutionNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'resolved_by_user_id' }),
    __metadata("design:type", String)
], DocumentProcessingReview.prototype, "resolvedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'resolved_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], DocumentProcessingReview.prototype, "resolvedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'resolved_at' }),
    __metadata("design:type", Date)
], DocumentProcessingReview.prototype, "resolvedAt", void 0);
exports.DocumentProcessingReview = DocumentProcessingReview = __decorate([
    (0, typeorm_1.Entity)({ name: 'document_processing_reviews' }),
    (0, typeorm_1.Index)(['requestId']),
    (0, typeorm_1.Index)(['responseId']),
    (0, typeorm_1.Index)(['userId', 'status'])
], DocumentProcessingReview);
//# sourceMappingURL=document-processing-review.entity.js.map