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
exports.LedgerEntry = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const category_entity_1 = require("./category.entity");
const enums_1 = require("./enums");
const ledger_entry_split_entity_1 = require("./ledger-entry-split.entity");
const ledger_entry_attachment_entity_1 = require("./ledger-entry-attachment.entity");
const ledger_group_entity_1 = require("./ledger-group.entity");
const ledger_group_member_entity_1 = require("./ledger-group-member.entity");
const recurrence_rule_entity_1 = require("./recurrence-rule.entity");
const transaction_entity_1 = require("./transaction.entity");
const user_entity_1 = require("./user.entity");
let LedgerEntry = class LedgerEntry extends base_entity_1.SoftDeletableEntity {
};
exports.LedgerEntry = LedgerEntry;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'group_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "groupId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_entity_1.LedgerGroup, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'group_id' }),
    __metadata("design:type", ledger_group_entity_1.LedgerGroup)
], LedgerEntry.prototype, "group", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.LedgerEntryKind, enumName: 'ledger_entry_kind' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 500 }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "description", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], LedgerEntry.prototype, "amount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'date' }),
    __metadata("design:type", Date)
], LedgerEntry.prototype, "date", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'paid_by_member_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "paidByMemberId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ledger_group_member_entity_1.LedgerGroupMember, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'paid_by_member_id' }),
    __metadata("design:type", ledger_group_member_entity_1.LedgerGroupMember)
], LedgerEntry.prototype, "paidByMember", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.LedgerSplitType, enumName: 'ledger_split_type' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "splitType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "categoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata("design:type", category_entity_1.Category)
], LedgerEntry.prototype, "category", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "recurrenceRuleId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => recurrence_rule_entity_1.RecurrenceRule, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'recurrence_rule_id' }),
    __metadata("design:type", recurrence_rule_entity_1.RecurrenceRule)
], LedgerEntry.prototype, "recurrenceRule", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'settlement_for_entry_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "settlementForEntryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => LedgerEntry, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'settlement_for_entry_id' }),
    __metadata("design:type", LedgerEntry)
], LedgerEntry.prototype, "settlementForEntry", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'transaction_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], LedgerEntry.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'created_by_user_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "createdByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerEntry.prototype, "createdByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'updated_by_user_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "updatedByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'updated_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], LedgerEntry.prototype, "updatedByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'bigint', nullable: true, name: 'splitwise_id' }),
    __metadata("design:type", String)
], LedgerEntry.prototype, "splitwiseId", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_entry_split_entity_1.LedgerEntrySplit, (s) => s.entry),
    __metadata("design:type", Array)
], LedgerEntry.prototype, "splits", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => ledger_entry_attachment_entity_1.LedgerEntryAttachment, (a) => a.entry),
    __metadata("design:type", Array)
], LedgerEntry.prototype, "attachments", void 0);
exports.LedgerEntry = LedgerEntry = __decorate([
    (0, typeorm_1.Entity)({ name: 'ledger_entries' }),
    (0, typeorm_1.Index)(['groupId', 'date']),
    (0, typeorm_1.Index)(['paidByMemberId', 'date']),
    (0, typeorm_1.Index)('ix_ledger_entries__active', ['groupId', 'date'], {
        where: '"deleted_at" IS NULL',
    }),
    (0, typeorm_1.Index)('uq_ledger_entries__splitwise_id_paid_by', ['splitwiseId', 'paidByMemberId'], {
        unique: true,
        where: '"splitwise_id" IS NOT NULL',
    }),
    (0, typeorm_1.Check)(`"amount" > 0`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], LedgerEntry);
//# sourceMappingURL=ledger-entry.entity.js.map