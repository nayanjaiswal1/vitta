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
exports.TransactionAttachment = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transaction_entity_1 = require("./transaction.entity");
const user_entity_1 = require("./user.entity");
let TransactionAttachment = class TransactionAttachment extends base_entity_1.BaseEntity {
};
exports.TransactionAttachment = TransactionAttachment;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'transaction_id' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], TransactionAttachment.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'uploaded_by_user_id' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "uploadedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'uploaded_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], TransactionAttachment.prototype, "uploadedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, name: 'file_url' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "fileUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, name: 'file_name' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, name: 'mime_type' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "mimeType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', name: 'file_size_bytes' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "fileSizeBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'sha256' }),
    __metadata("design:type", String)
], TransactionAttachment.prototype, "sha256", void 0);
exports.TransactionAttachment = TransactionAttachment = __decorate([
    (0, typeorm_1.Entity)({ name: 'transaction_attachments' }),
    (0, typeorm_1.Index)(['transactionId'])
], TransactionAttachment);
//# sourceMappingURL=transaction-attachment.entity.js.map