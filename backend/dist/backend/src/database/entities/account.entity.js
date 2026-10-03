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
exports.Account = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let Account = class Account extends base_entity_1.VersionedSoftDeletableEntity {
};
exports.Account = Account;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], Account.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], Account.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], Account.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, update: false }),
    __metadata("design:type", String)
], Account.prototype, "slug", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.AccountType, enumName: 'account_type' }),
    __metadata("design:type", String)
], Account.prototype, "type", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ default: 0, comment: 'Cached balance maintained by application layer' }),
    __metadata("design:type", Number)
], Account.prototype, "balance", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], Account.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'account_number_last4' }),
    __metadata("design:type", String)
], Account.prototype, "accountNumberLast4", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'alternate_account_numbers',
    }),
    __metadata("design:type", Array)
], Account.prototype, "alternateAccountNumbers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'bank_name' }),
    __metadata("design:type", String)
], Account.prototype, "bankName", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'alternate_bank_names',
    }),
    __metadata("design:type", Array)
], Account.prototype, "alternateBankNames", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'ifsc_code' }),
    __metadata("design:type", String)
], Account.prototype, "ifscCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'swift_code' }),
    __metadata("design:type", String)
], Account.prototype, "swiftCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'iban' }),
    __metadata("design:type", String)
], Account.prototype, "iban", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'routing_number' }),
    __metadata("design:type", String)
], Account.prototype, "routingNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true }),
    __metadata("design:type", String)
], Account.prototype, "icon", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 16, nullable: true }),
    __metadata("design:type", String)
], Account.prototype, "color", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], Account.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'include_in_total' }),
    __metadata("design:type", Boolean)
], Account.prototype, "includeInTotal", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_primary' }),
    __metadata("design:type", Boolean)
], Account.prototype, "isPrimary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], Account.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.AccountReconciliationStatus,
        default: enums_1.AccountReconciliationStatus.NONE,
        enumName: 'account_reconciliation_status',
        name: 'reconciliation_status',
    }),
    __metadata("design:type", String)
], Account.prototype, "reconciliationStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_reconciled_at' }),
    __metadata("design:type", Date)
], Account.prototype, "lastReconciledAt", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ nullable: true }),
    __metadata("design:type", Number)
], Account.prototype, "lastReconciledBalance", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        nullable: true,
        name: 'statement_password_encrypted',
        transformer: transformers_1.encryptedTransformer,
    }),
    __metadata("design:type", String)
], Account.prototype, "statementPassword", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_temporary' }),
    __metadata("design:type", Boolean)
], Account.prototype, "isTemporary", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'temp_account_source' }),
    __metadata("design:type", String)
], Account.prototype, "tempAccountSource", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'linked_to_account_id' }),
    __metadata("design:type", String)
], Account.prototype, "linkedToAccountId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Account, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'linked_to_account_id' }),
    __metadata("design:type", Account)
], Account.prototype, "linkedToAccount", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Account, (a) => a.linkedToAccount),
    __metadata("design:type", Array)
], Account.prototype, "linkedAccounts", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'matching_keywords',
    }),
    __metadata("design:type", Array)
], Account.prototype, "matchingKeywords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'smallint', default: 100, name: 'matching_confidence' }),
    __metadata("design:type", Number)
], Account.prototype, "matchingConfidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true, name: 'statement_metadata' }),
    __metadata("design:type", Object)
], Account.prototype, "statementMetadata", void 0);
exports.Account = Account = __decorate([
    (0, typeorm_1.Entity)({ name: 'accounts' }),
    (0, typeorm_1.Unique)('uq_accounts__user_id_name', ['userId', 'name']),
    (0, typeorm_1.Index)(['userId', 'isActive']),
    (0, typeorm_1.Check)(`"matching_confidence" BETWEEN 0 AND 100`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], Account);
