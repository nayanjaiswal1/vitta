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
exports.EmailMessage = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const email_connection_entity_1 = require("./email-connection.entity");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let EmailMessage = class EmailMessage extends base_entity_1.BaseEntity {
};
exports.EmailMessage = EmailMessage;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], EmailMessage.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'connection_id' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "connectionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => email_connection_entity_1.EmailConnection, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'connection_id' }),
    __metadata("design:type", email_connection_entity_1.EmailConnection)
], EmailMessage.prototype, "connection", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, name: 'message_id' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "messageId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 200, nullable: true, name: 'thread_id' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "threadId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, name: 'from_address' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "fromAddress", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500, nullable: true, name: 'to_address' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "toAddress", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 1000 }),
    __metadata("design:type", String)
], EmailMessage.prototype, "subject", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', name: 'email_date' }),
    __metadata("design:type", Date)
], EmailMessage.prototype, "emailDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'text_content' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "textContent", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'html_content' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "htmlContent", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], EmailMessage.prototype, "headers", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.EmailParsingStatus,
        default: enums_1.EmailParsingStatus.PENDING,
        enumName: 'email_parsing_status',
        name: 'parsing_status',
    }),
    __metadata("design:type", String)
], EmailMessage.prototype, "parsingStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'parsed_at' }),
    __metadata("design:type", Date)
], EmailMessage.prototype, "parsedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'parse_attempts' }),
    __metadata("design:type", Number)
], EmailMessage.prototype, "parseAttempts", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'parsing_error' }),
    __metadata("design:type", String)
], EmailMessage.prototype, "parsingError", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]" }),
    __metadata("design:type", Array)
], EmailMessage.prototype, "labels", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_starred' }),
    __metadata("design:type", Boolean)
], EmailMessage.prototype, "isStarred", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_archived' }),
    __metadata("design:type", Boolean)
], EmailMessage.prototype, "isArchived", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'attachment_count' }),
    __metadata("design:type", Number)
], EmailMessage.prototype, "attachmentCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'body_size_bytes' }),
    __metadata("design:type", Number)
], EmailMessage.prototype, "bodySizeBytes", void 0);
__decorate([
    (0, typeorm_1.OneToMany)('EmailExtractedTransaction', (e) => e.emailMessage),
    __metadata("design:type", Array)
], EmailMessage.prototype, "extractedTransactions", void 0);
exports.EmailMessage = EmailMessage = __decorate([
    (0, typeorm_1.Entity)({ name: 'email_messages' }),
    (0, typeorm_1.Unique)('uq_email_messages__connection_id_message_id', ['connectionId', 'messageId']),
    (0, typeorm_1.Index)(['userId', 'emailDate']),
    (0, typeorm_1.Index)(['connectionId', 'parsingStatus']),
    (0, typeorm_1.Index)(['threadId'])
], EmailMessage);
//# sourceMappingURL=email-message.entity.js.map