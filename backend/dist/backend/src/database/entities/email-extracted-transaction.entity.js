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
exports.EmailExtractedTransaction = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const transformers_1 = require("../common/transformers");
const email_message_entity_1 = require("./email-message.entity");
const enums_1 = require("./enums");
const transaction_entity_1 = require("./transaction.entity");
let EmailExtractedTransaction = class EmailExtractedTransaction extends base_entity_1.BaseEntity {
};
exports.EmailExtractedTransaction = EmailExtractedTransaction;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'email_message_id' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "emailMessageId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => email_message_entity_1.EmailMessage, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'email_message_id' }),
    __metadata("design:type", email_message_entity_1.EmailMessage)
], EmailExtractedTransaction.prototype, "emailMessage", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], EmailExtractedTransaction.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date', name: 'transaction_date' }),
    __metadata("design:type", Date)
], EmailExtractedTransaction.prototype, "transactionDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'merchant_name' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "merchantName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.TransactionType, enumName: 'transaction_type' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 5, scale: 4, transformer: transformers_1.numericTransformer }),
    __metadata("design:type", Number)
], EmailExtractedTransaction.prototype, "confidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'committed_transaction_id' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "committedTransactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'committed_transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], EmailExtractedTransaction.prototype, "committedTransaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 40, name: 'ai_provider' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "aiProvider", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 80, nullable: true, name: 'ai_model' }),
    __metadata("design:type", String)
], EmailExtractedTransaction.prototype, "aiModel", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'raw_data' }),
    __metadata("design:type", Object)
], EmailExtractedTransaction.prototype, "rawData", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'user_edits' }),
    __metadata("design:type", Object)
], EmailExtractedTransaction.prototype, "userEdits", void 0);
exports.EmailExtractedTransaction = EmailExtractedTransaction = __decorate([
    (0, typeorm_1.Entity)({ name: 'email_extracted_transactions' }),
    (0, typeorm_1.Index)(['emailMessageId']),
    (0, typeorm_1.Index)(['committedTransactionId']),
    (0, typeorm_1.Check)(`"amount" >= 0`),
    (0, typeorm_1.Check)(`"confidence" BETWEEN 0 AND 1`)
], EmailExtractedTransaction);
//# sourceMappingURL=email-extracted-transaction.entity.js.map