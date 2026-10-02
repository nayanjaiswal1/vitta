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
exports.DocumentUpload = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const user_entity_1 = require("./user.entity");
let DocumentUpload = class DocumentUpload extends base_entity_1.BaseEntity {
};
exports.DocumentUpload = DocumentUpload;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], DocumentUpload.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, name: 'file_name' }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "fileName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, name: 'file_hash' }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "fileHash", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, name: 'mime_type' }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "mimeType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', name: 'size_bytes' }),
    __metadata("design:type", Number)
], DocumentUpload.prototype, "sizeBytes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20 }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], DocumentUpload.prototype, "error", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', default: () => "'[]'::jsonb" }),
    __metadata("design:type", Array)
], DocumentUpload.prototype, "statements", void 0);
exports.DocumentUpload = DocumentUpload = __decorate([
    (0, typeorm_1.Entity)({ name: 'document_uploads' }),
    (0, typeorm_1.Index)(['userId', 'fileHash'], { unique: true }),
    (0, typeorm_1.Index)(['userId', 'createdAt'])
], DocumentUpload);
