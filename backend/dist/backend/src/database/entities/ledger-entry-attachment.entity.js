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
exports.LedgerEntryAttachment = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const ledger_entry_entity_1 = require("./ledger-entry.entity");
const user_entity_1 = require("./user.entity");
let LedgerEntryAttachment = class LedgerEntryAttachment extends base_entity_1.BaseEntity {
};
exports.LedgerEntryAttachment = LedgerEntryAttachment;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'entry_id' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "entryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'entry_id' }),
    __metadata("design:type", ledger_entry_entity_1.LedgerEntry)
], LedgerEntryAttachment.prototype, "entry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'uploaded_by_user_id' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "uploadedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'uploaded_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerEntryAttachment.prototype, "uploadedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1024, name: 'file_url' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "fileUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, name: 'file_name' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, name: 'mime_type' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "mimeType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', name: 'file_size_bytes' }),
    __metadata("design:type", String)
], LedgerEntryAttachment.prototype, "fileSizeBytes", void 0);
exports.LedgerEntryAttachment = LedgerEntryAttachment = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_entry_attachments' }),
    (0, typeorm_1.Index)(['entryId'])
], LedgerEntryAttachment);
//# sourceMappingURL=ledger-entry-attachment.entity.js.map