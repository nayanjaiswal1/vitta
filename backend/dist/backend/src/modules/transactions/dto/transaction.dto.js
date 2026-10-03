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
exports.SettleTradesDto =
  exports.BulkApplyTransactionsDto =
  exports.BulkTheyPaidDto =
  exports.BulkSplitDto =
  exports.BulkNewCategoryDto =
  exports.BulkNewAccountDto =
  exports.BulkTransactionPatchDto =
  exports.MAX_BULK_APPLY =
  exports.GetStatsDto =
  exports.UpdateTransactionDto =
  exports.CreateTransactionDto =
  exports.TransactionLineItemDto =
  exports.TransactionScope =
  exports.TransactionStatus =
  exports.TransactionType =
    void 0;
const class_validator_1 = require('class-validator');
const class_transformer_1 = require('class-transformer');
const swagger_1 = require('@nestjs/swagger');
const entities_1 = require('../../../database/entities');
Object.defineProperty(exports, 'TransactionType', {
  enumerable: true,
  get: function () {
    return entities_1.TransactionType;
  },
});
var TransactionStatus;
(function (TransactionStatus) {
  TransactionStatus['DRAFT'] = 'draft';
  TransactionStatus['PENDING_REVIEW'] = 'pending_review';
  TransactionStatus['CONFIRMED'] = 'confirmed';
  TransactionStatus['SETTLED'] = 'settled';
  TransactionStatus['CANCELLED'] = 'cancelled';
})(TransactionStatus || (exports.TransactionStatus = TransactionStatus = {}));
var TransactionScope;
(function (TransactionScope) {
  TransactionScope['PERSONAL'] = 'personal';
  TransactionScope['SHARED'] = 'shared';
  TransactionScope['GROUP'] = 'group';
  TransactionScope['FAMILY'] = 'family';
  TransactionScope['LEND'] = 'lend';
  TransactionScope['BORROW'] = 'borrow';
})(TransactionScope || (exports.TransactionScope = TransactionScope = {}));
class TransactionLineItemDto {}
exports.TransactionLineItemDto = TransactionLineItemDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Line item amount', minimum: 0.01 }),
    (0, class_validator_1.IsNumber)({}, { message: 'Line item amount must be a number' }),
    (0, class_validator_1.Min)(0.01, { message: 'Line item amount must be greater than 0' }),
    __metadata('design:type', Number),
  ],
  TransactionLineItemDto.prototype,
  'amount',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Category ID for this line item',
      format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)(
      (o) => o.categoryId !== null && o.categoryId !== undefined && o.categoryId !== '',
    ),
    (0, class_validator_1.IsUUID)('4', { message: 'Line item category ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  TransactionLineItemDto.prototype,
  'categoryId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Line item description', maxLength: 500 }),
    (0, class_validator_1.IsString)({ message: 'Line item description must be a string' }),
    (0, class_validator_1.MaxLength)(500, {
      message: 'Line item description must not exceed 500 characters',
    }),
    __metadata('design:type', String),
  ],
  TransactionLineItemDto.prototype,
  'description',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Quantity (defaults to 1)',
      minimum: 0.0001,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(
      { maxDecimalPlaces: 4 },
      { message: 'Line item quantity must be a number' },
    ),
    (0, class_validator_1.Min)(0.0001),
    (0, class_validator_1.Max)(999999),
    __metadata('design:type', Number),
  ],
  TransactionLineItemDto.prototype,
  'quantity',
  void 0,
);
class CreateTransactionDto {}
exports.CreateTransactionDto = CreateTransactionDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      enum: entities_1.TransactionType,
      description: 'Type of transaction',
    }),
    (0, class_validator_1.IsEnum)(entities_1.TransactionType, {
      message: 'Type must be one of: income, expense, transfer, settlement',
    }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'type',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      description:
        'Transaction amount. Required unless lineItems is provided (amount is then ' +
        'derived as their sum). Positive, except an expense may be negative: a refund or ' +
        'cashback credited back against a purchase.',
    }),
    (0, class_validator_1.ValidateIf)((o) => !o.lineItems?.length),
    (0, class_validator_1.IsNumber)({}, { message: 'Amount must be a number' }),
    (0, class_validator_1.NotEquals)(0, { message: 'Amount must not be zero' }),
    __metadata('design:type', Number),
  ],
  CreateTransactionDto.prototype,
  'amount',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Transaction description', maxLength: 200 }),
    (0, class_validator_1.IsString)({ message: 'Description must be a string' }),
    (0, class_validator_1.MaxLength)(200, {
      message: 'Description must not exceed 200 characters',
    }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'description',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Transaction date' }),
    (0, class_validator_1.IsDate)({ message: 'Date must be a valid date' }),
    (0, class_transformer_1.Type)(() => Date),
    __metadata('design:type', Date),
  ],
  CreateTransactionDto.prototype,
  'date',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Account ID', format: 'uuid' }),
    (0, class_validator_1.IsUUID)('4', { message: 'Account ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'accountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Required for a transfer: the account the money goes to (accountId is where it leaves). ' +
        'Paying a credit card bill is a transfer from the bank account to the card.',
      format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4', { message: 'Transfer account ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'transferToAccountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'For a refund/cashback (an expense with a negative amount): the purchase it came back ' +
        'from, so that purchase shows its net price',
      format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4', { message: 'Refund purchase ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'refundOfTransactionId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Category ID', format: 'uuid' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)(
      (o) => o.categoryId !== null && o.categoryId !== undefined && o.categoryId !== '',
    ),
    (0, class_validator_1.IsUUID)('4', { message: 'Category ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'categoryId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Transaction currency code (defaults to the account currency)',
      maxLength: 3,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(3, { message: 'Currency code must be 3 characters' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'currency',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Transaction notes' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000, { message: 'Notes must not exceed 1000 characters' }),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'notes',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Location where transaction occurred' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'location',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Tag IDs', type: [String] }),
    (0, class_validator_1.IsOptional)(),
    __metadata('design:type', Array),
  ],
  CreateTransactionDto.prototype,
  'tagIds',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Additional metadata' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  CreateTransactionDto.prototype,
  'metadata',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ enum: TransactionStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(TransactionStatus),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'status',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ enum: TransactionScope }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(TransactionScope),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'scope',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Save item for manual review' }),
    (0, class_validator_1.IsOptional)(),
    __metadata('design:type', Boolean),
  ],
  CreateTransactionDto.prototype,
  'reviewRequired',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Review note or confidence guidance' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'reviewNotes',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Line items for split transactions',
      type: [TransactionLineItemDto],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => TransactionLineItemDto),
    __metadata('design:type', Array),
  ],
  CreateTransactionDto.prototype,
  'lineItems',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Source type',
      enum: entities_1.TransactionSource,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.TransactionSource),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'sourceType',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Source ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)(
      (o) => o.sourceId !== null && o.sourceId !== undefined && o.sourceId !== '',
    ),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'sourceId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Idempotency key to prevent duplicate creation',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'idempotencyKey',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Who was paid / who paid ("Swiggy", "Sharma Store"). Optional: a known brand is read from the description when omitted, and stored by its canonical name.',
      maxLength: 255,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'merchantName',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Clean, human-friendly title, distinct from the raw description (the bank text). When omitted it is the merchant, else the description.',
      maxLength: 500,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata('design:type', String),
  ],
  CreateTransactionDto.prototype,
  'name',
  void 0,
);
class UpdateTransactionDto {}
exports.UpdateTransactionDto = UpdateTransactionDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Expected transaction version for optimistic concurrency checks',
      minimum: 1,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata('design:type', Number),
  ],
  UpdateTransactionDto.prototype,
  'version',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      enum: entities_1.TransactionType,
      description: 'Type of transaction',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.TransactionType, {
      message: 'Type must be one of: income, expense, transfer, settlement',
    }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'type',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Transaction amount; negative only on an expense (a refund or cashback)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({}, { message: 'Amount must be a number' }),
    (0, class_validator_1.NotEquals)(0, { message: 'Amount must not be zero' }),
    __metadata('design:type', Number),
  ],
  UpdateTransactionDto.prototype,
  'amount',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'For a transfer: the account the money goes to (accountId is where it leaves)',
      format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((o) => o.transferToAccountId !== null),
    (0, class_validator_1.IsUUID)('4', { message: 'Transfer account ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'transferToAccountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'For a refund/cashback: the purchase it came back from; null unlinks it',
      format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((o) => o.refundOfTransactionId !== null),
    (0, class_validator_1.IsUUID)('4', { message: 'Refund purchase ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'refundOfTransactionId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Transaction description', maxLength: 200 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)({ message: 'Description must be a string' }),
    (0, class_validator_1.MaxLength)(200, {
      message: 'Description must not exceed 200 characters',
    }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'description',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Who was paid / who paid; null clears it (a known brand in the description then fills it)',
      maxLength: 255,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((o) => o.merchantName !== null),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'merchantName',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Clean, human-friendly title; the raw description is kept as it is',
      maxLength: 500,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Transaction date' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Date),
    __metadata('design:type', Date),
  ],
  UpdateTransactionDto.prototype,
  'date',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Account ID', format: 'uuid' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4', { message: 'Account ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'accountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Category ID', format: 'uuid' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)((o) => o.categoryId !== null && o.categoryId !== undefined),
    (0, class_validator_1.IsUUID)('4', { message: 'Category ID must be a valid UUID' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'categoryId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'Line items for split transactions. When provided, this REPLACES the full set of ' +
        'existing line items (not a merge/patch), and the transaction amount is recomputed as ' +
        'their sum. Pass an empty array to remove all line items and fall back to a plain amount.',
      type: [TransactionLineItemDto],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => TransactionLineItemDto),
    __metadata('design:type', Array),
  ],
  UpdateTransactionDto.prototype,
  'lineItems',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Transaction currency code (defaults to the account currency)',
      maxLength: 3,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(3, { message: 'Currency code must be 3 characters' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'currency',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Transaction notes' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000, { message: 'Notes must not exceed 1000 characters' }),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'notes',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Location where transaction occurred' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'location',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Tag IDs', type: [String] }),
    (0, class_validator_1.IsOptional)(),
    __metadata('design:type', Array),
  ],
  UpdateTransactionDto.prototype,
  'tagIds',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Additional metadata' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata('design:type', Object),
  ],
  UpdateTransactionDto.prototype,
  'metadata',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ enum: TransactionStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(TransactionStatus),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'status',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ enum: TransactionScope }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(TransactionScope),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'scope',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Save item for manual review' }),
    (0, class_validator_1.IsOptional)(),
    __metadata('design:type', Boolean),
  ],
  UpdateTransactionDto.prototype,
  'reviewRequired',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Review note or confidence guidance' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'reviewNotes',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Source type',
      enum: entities_1.TransactionSource,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.TransactionSource),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'sourceType',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Source ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.ValidateIf)(
      (o) => o.sourceId !== null && o.sourceId !== undefined && o.sourceId !== '',
    ),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  UpdateTransactionDto.prototype,
  'sourceId',
  void 0,
);
class GetStatsDto {}
exports.GetStatsDto = GetStatsDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Start date for stats', example: '2025-01-01' }),
    (0, class_validator_1.IsString)({ message: 'Start date must be a string in ISO format' }),
    __metadata('design:type', String),
  ],
  GetStatsDto.prototype,
  'startDate',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'End date for stats', example: '2025-12-31' }),
    (0, class_validator_1.IsString)({ message: 'End date must be a string in ISO format' }),
    __metadata('design:type', String),
  ],
  GetStatsDto.prototype,
  'endDate',
  void 0,
);
exports.MAX_BULK_APPLY = 500;
class BulkTransactionPatchDto extends UpdateTransactionDto {}
exports.BulkTransactionPatchDto = BulkTransactionPatchDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ format: 'uuid' }),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  BulkTransactionPatchDto.prototype,
  'id',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Category by name; a new one is created under its parent',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkTransactionPatchDto.prototype,
  'category',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Account by name (unknown names are ignored)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkTransactionPatchDto.prototype,
  'account',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: 'Transfer target account by name' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkTransactionPatchDto.prototype,
  'toAccount',
  void 0,
);
class BulkNewAccountDto {}
exports.BulkNewAccountDto = BulkNewAccountDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata('design:type', String),
  ],
  BulkNewAccountDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Account type, e.g. investment' }),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkNewAccountDto.prototype,
  'type',
  void 0,
);
class BulkNewCategoryDto {}
exports.BulkNewCategoryDto = BulkNewCategoryDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata('design:type', String),
  ],
  BulkNewCategoryDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Parent category name; defaults to "Other"',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkNewCategoryDto.prototype,
  'parent',
  void 0,
);
class BulkSplitDto {}
exports.BulkSplitDto = BulkSplitDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ format: 'uuid', description: 'The transaction to split' }),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  BulkSplitDto.prototype,
  'transactionId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ type: [String], description: "People's names (not the caller)" }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata('design:type', Array),
  ],
  BulkSplitDto.prototype,
  'with',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Group name; omitted → the one-to-one with that person',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkSplitDto.prototype,
  'group',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: "The caller's part of an expense; omitted → equal split",
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata('design:type', Number),
  ],
  BulkSplitDto.prototype,
  'myShare',
  void 0,
);
class BulkTheyPaidDto {}
exports.BulkTheyPaidDto = BulkTheyPaidDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'Who paid (one person, not the caller)' }),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkTheyPaidDto.prototype,
  'paidBy',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description: 'Group name; omitted → the one-to-one with that person',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata('design:type', String),
  ],
  BulkTheyPaidDto.prototype,
  'group',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ description: 'What was bought' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata('design:type', String),
  ],
  BulkTheyPaidDto.prototype,
  'name',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata('design:type', Number),
  ],
  BulkTheyPaidDto.prototype,
  'amount',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({ example: '2026-08-15' }),
    (0, class_validator_1.IsDateString)(),
    __metadata('design:type', String),
  ],
  BulkTheyPaidDto.prototype,
  'date',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({ description: "The caller's part; omitted → all of it" }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata('design:type', Number),
  ],
  BulkTheyPaidDto.prototype,
  'myShare',
  void 0,
);
class BulkApplyTransactionsDto {}
exports.BulkApplyTransactionsDto = BulkApplyTransactionsDto;
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [BulkTransactionPatchDto],
      description: 'Per-transaction patches — only the fields present are changed',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(exports.MAX_BULK_APPLY),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BulkTransactionPatchDto),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'updates',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [String],
      description: 'Transaction ids to delete',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(exports.MAX_BULK_APPLY),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'deleteIds',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [BulkNewAccountDto],
      description: 'Accounts to create first',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BulkNewAccountDto),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'newAccounts',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [BulkNewCategoryDto],
      description: 'Parents for new categories',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BulkNewCategoryDto),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'newCategories',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [BulkSplitDto],
      description:
        'Splits with people/groups, applied after the edits (each reports its own error)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(exports.MAX_BULK_APPLY),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BulkSplitDto),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'splits',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      type: [BulkTheyPaidDto],
      description: 'Expenses people paid for me, added to our one-to-one or group',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(exports.MAX_BULK_APPLY),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => BulkTheyPaidDto),
    __metadata('design:type', Array),
  ],
  BulkApplyTransactionsDto.prototype,
  'theyPaid',
  void 0,
);
class SettleTradesDto {}
exports.SettleTradesDto = SettleTradesDto;
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      type: [String],
      description:
        'Bank-side income/expense rows of trading: money sent to and received from the broker',
    }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMinSize)(1),
    (0, class_validator_1.ArrayMaxSize)(exports.MAX_BULK_APPLY),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata('design:type', Array),
  ],
  SettleTradesDto.prototype,
  'transactionIds',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiProperty)({
      format: 'uuid',
      description: 'The trading/demat account the money moved to/from',
    }),
    (0, class_validator_1.IsUUID)('4'),
    __metadata('design:type', String),
  ],
  SettleTradesDto.prototype,
  'tradingAccountId',
  void 0,
);
__decorate(
  [
    (0, swagger_1.ApiPropertyOptional)({
      description:
        'The trades are closed: record received − sent as one profit (income) or loss (expense)',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata('design:type', Boolean),
  ],
  SettleTradesDto.prototype,
  'bookProfitLoss',
  void 0,
);
