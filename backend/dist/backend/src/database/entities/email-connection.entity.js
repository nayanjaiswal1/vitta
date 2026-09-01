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
exports.EmailConnection = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let EmailConnection = class EmailConnection extends base_entity_1.SoftDeletableEntity {
};
exports.EmailConnection = EmailConnection;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], EmailConnection.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'citext' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "email", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.EmailProvider, enumName: 'email_provider' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "provider", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'imap_password_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], EmailConnection.prototype, "imapPassword", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'access_token_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], EmailConnection.prototype, "accessToken", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'refresh_token_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], EmailConnection.prototype, "refreshToken", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'token_expires_at' }),
    __metadata("design:type", Date)
], EmailConnection.prototype, "tokenExpiresAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'imap_host' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "imapHost", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'imap_port' }),
    __metadata("design:type", Number)
], EmailConnection.prototype, "imapPort", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'use_tls' }),
    __metadata("design:type", Boolean)
], EmailConnection.prototype, "useTls", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.EmailConnectionStatus,
        default: enums_1.EmailConnectionStatus.DISCONNECTED,
        enumName: 'email_connection_status',
    }),
    __metadata("design:type", String)
], EmailConnection.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true, name: 'error_message' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "errorMessage", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_sync_at' }),
    __metadata("design:type", Date)
], EmailConnection.prototype, "lastSyncAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'last_sync_history_id' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "lastSyncHistoryId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', default: 0, name: 'transactions_extracted' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "transactionsExtracted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', default: 0, name: 'orders_extracted' }),
    __metadata("design:type", String)
], EmailConnection.prototype, "ordersExtracted", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'auto_sync' }),
    __metadata("design:type", Boolean)
], EmailConnection.prototype, "autoSync", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], EmailConnection.prototype, "preferences", void 0);
exports.EmailConnection = EmailConnection = __decorate([
    (0, typeorm_1.Entity)({ name: 'email_connections' }),
    (0, typeorm_1.Unique)('uq_email_connections__user_id_email', ['userId', 'email']),
    (0, typeorm_1.Index)(['userId', 'status']),
    (0, typeorm_1.Check)(`("imap_port" IS NULL) OR ("imap_port" BETWEEN 1 AND 65535)`)
], EmailConnection);
//# sourceMappingURL=email-connection.entity.js.map