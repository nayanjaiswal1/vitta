'use strict';
var __decorate =
  (this && this.__decorate) ||
  function (decorators, target, key, desc) {
    var c = arguments.length,
      r =
        c < 3
          ? target
          : desc === null
            ? (desc = Object.getOwnPropertyDescriptor(target, key))
            : desc,
      d;
    if (typeof Reflect === 'object' && typeof Reflect.decorate === 'function')
      r = Reflect.decorate(decorators, target, key, desc);
    else
      for (var i = decorators.length - 1; i >= 0; i--)
        if ((d = decorators[i]))
          r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return (c > 3 && r && Object.defineProperty(target, key, r), r);
  };
var __metadata =
  (this && this.__metadata) ||
  function (k, v) {
    if (typeof Reflect === 'object' && typeof Reflect.metadata === 'function')
      return Reflect.metadata(k, v);
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.statementMeta = exports.Transaction = void 0;
const typeorm_1 = require('typeorm');
const base_entity_1 = require('../common/base.entity');
const money_1 = require('../common/money');
const account_entity_1 = require('./account.entity');
const category_entity_1 = require('./category.entity');
const document_processing_request_entity_1 = require('./document-processing-request.entity');
const ledger_entry_entity_1 = require('./ledger-entry.entity');
const enums_1 = require('./enums');
const recurrence_rule_entity_1 = require('./recurrence-rule.entity');
const transaction_attachment_entity_1 = require('./transaction-attachment.entity');
const transaction_line_item_entity_1 = require('./transaction-line-item.entity');
const transaction_tag_entity_1 = require('./transaction-tag.entity');
const user_entity_1 = require('./user.entity');
let Transaction = class Transaction extends base_entity_1.VersionedSoftDeletableEntity {
  get description() {
    return this.metadata?.statementText ?? this.name ?? '';
  }
  set description(text) {
    this.metadata = { ...this.metadata, statementText: text };
  }
  toJSON() {
    return { ...this, description: this.description };
  }
};
exports.Transaction = Transaction;
__decorate(
  [(0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }), __metadata('design:type', String)],
  Transaction.prototype,
  'userId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata('design:type', user_entity_1.User),
  ],
  Transaction.prototype,
  'user',
  void 0,
);
__decorate(
  [(0, typeorm_1.Column)({ type: 'uuid', name: 'account_id' }), __metadata('design:type', String)],
  Transaction.prototype,
  'accountId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'account_id' }),
    __metadata('design:type', account_entity_1.Account),
  ],
  Transaction.prototype,
  'account',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'category_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'categoryId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, {
      onDelete: 'SET NULL',
      nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'category_id' }),
    __metadata('design:type', category_entity_1.Category),
  ],
  Transaction.prototype,
  'category',
  void 0,
);
__decorate(
  [(0, typeorm_1.Column)({ type: 'varchar', length: 500 }), __metadata('design:type', String)],
  Transaction.prototype,
  'name',
  void 0,
);
__decorate(
  [(0, money_1.MoneyColumn)(), __metadata('design:type', Number)],
  Transaction.prototype,
  'amount',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({
      type: 'enum',
      enum: enums_1.TransactionType,
      enumName: 'transaction_type',
    }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'type',
  void 0,
);
__decorate(
  [(0, typeorm_1.Column)({ type: 'date' }), __metadata('design:type', Date)],
  Transaction.prototype,
  'date',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'currency',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({
      type: 'enum',
      enum: enums_1.TransactionSource,
      default: enums_1.TransactionSource.MANUAL,
      enumName: 'transaction_source',
      name: 'source_kind',
    }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'sourceKind',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'source_ref' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'sourceRef',
  void 0,
);
__decorate(
  [(0, typeorm_1.Column)({ type: 'text', nullable: true }), __metadata('design:type', String)],
  Transaction.prototype,
  'notes',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'location',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({
      type: 'varchar',
      length: 120,
      nullable: true,
      name: 'reference_number',
    }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'referenceNumber',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'merchant_name' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'merchantName',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'transfer_to_account_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'transferToAccountId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => account_entity_1.Account, {
      onDelete: 'SET NULL',
      nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'transfer_to_account_id' }),
    __metadata('design:type', account_entity_1.Account),
  ],
  Transaction.prototype,
  'transferToAccount',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'transfer_pair_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'transferPairId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => Transaction, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'transfer_pair_id' }),
    __metadata('design:type', Transaction),
  ],
  Transaction.prototype,
  'transferPair',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'merged_into_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'mergedIntoId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => Transaction, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'merged_into_id' }),
    __metadata('design:type', Transaction),
  ],
  Transaction.prototype,
  'mergedInto',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'merged_at' }),
    __metadata('design:type', Date),
  ],
  Transaction.prototype,
  'mergedAt',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({
      type: 'uuid',
      array: true,
      default: () => "'{}'::uuid[]",
      name: 'duplicate_exclusion_ids',
    }),
    __metadata('design:type', Array),
  ],
  Transaction.prototype,
  'duplicateExclusionIds',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'document_request_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'documentRequestId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => document_processing_request_entity_1.DocumentProcessingRequest, {
      onDelete: 'SET NULL',
      nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'document_request_id' }),
    __metadata('design:type', document_processing_request_entity_1.DocumentProcessingRequest),
  ],
  Transaction.prototype,
  'documentRequest',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'recurrence_rule_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'recurrenceRuleId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => recurrence_rule_entity_1.RecurrenceRule, {
      onDelete: 'SET NULL',
      nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'recurrence_rule_id' }),
    __metadata('design:type', recurrence_rule_entity_1.RecurrenceRule),
  ],
  Transaction.prototype,
  'recurrenceRule',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'ledger_entry_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'ledgerEntryId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => ledger_entry_entity_1.LedgerEntry, {
      onDelete: 'SET NULL',
      nullable: true,
    }),
    (0, typeorm_1.JoinColumn)({ name: 'ledger_entry_id' }),
    __metadata('design:type', ledger_entry_entity_1.LedgerEntry),
  ],
  Transaction.prototype,
  'ledgerEntry',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'review_required' }),
    __metadata('design:type', Boolean),
  ],
  Transaction.prototype,
  'reviewRequired',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'review_notes' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'reviewNotes',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({
      type: 'enum',
      enum: enums_1.TransactionStatus,
      default: enums_1.TransactionStatus.CONFIRMED,
      enumName: 'transaction_status',
    }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'status',
  void 0,
);
__decorate(
  [(0, typeorm_1.Column)({ type: 'jsonb', nullable: true }), __metadata('design:type', Object)],
  Transaction.prototype,
  'metadata',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', name: 'created_by_user_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'createdByUserId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'RESTRICT' }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by_user_id' }),
    __metadata('design:type', user_entity_1.User),
  ],
  Transaction.prototype,
  'createdByUser',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'updated_by_user_id' }),
    __metadata('design:type', String),
  ],
  Transaction.prototype,
  'updatedByUserId',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'updated_by_user_id' }),
    __metadata('design:type', user_entity_1.User),
  ],
  Transaction.prototype,
  'updatedByUser',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.OneToMany)(
      () => transaction_line_item_entity_1.TransactionLineItem,
      (li) => li.transaction,
    ),
    __metadata('design:type', Array),
  ],
  Transaction.prototype,
  'lineItems',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.OneToMany)(
      () => transaction_tag_entity_1.TransactionTag,
      (tt) => tt.transaction,
    ),
    __metadata('design:type', Array),
  ],
  Transaction.prototype,
  'tagLinks',
  void 0,
);
__decorate(
  [
    (0, typeorm_1.OneToMany)(
      () => transaction_attachment_entity_1.TransactionAttachment,
      (a) => a.transaction,
    ),
    __metadata('design:type', Array),
  ],
  Transaction.prototype,
  'attachments',
  void 0,
);
exports.Transaction = Transaction = __decorate(
  [
    (0, typeorm_1.Entity)({ name: 'transactions' }),
    (0, typeorm_1.Index)(['userId', 'date']),
    (0, typeorm_1.Index)(['accountId', 'date']),
    (0, typeorm_1.Index)(['userId', 'type', 'date']),
    (0, typeorm_1.Index)(['userId', 'categoryId', 'date']),
    (0, typeorm_1.Index)(['sourceKind', 'sourceRef']),
    (0, typeorm_1.Index)('ix_transactions__user_active', ['userId', 'date'], {
      where: '"deleted_at" IS NULL',
    }),
    (0, typeorm_1.Index)('ix_transactions__account_active', ['accountId', 'date'], {
      where: '"deleted_at" IS NULL',
    }),
    (0, typeorm_1.Check)(`"amount" >= 0 OR "type"::text IN ('expense', 'settlement')`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`),
    (0, typeorm_1.Check)(`"transfer_to_account_id" IS NULL OR "type" = 'transfer'`),
    (0, typeorm_1.Check)(`("type" = 'transfer') = ("transfer_to_account_id" IS NOT NULL)`),
  ],
  Transaction,
);
const statementMeta = (text, metadata) => ({
  ...metadata,
  statementText: text,
});
exports.statementMeta = statementMeta;
