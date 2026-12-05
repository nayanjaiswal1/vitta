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
exports.ApplyStatementSyncDto = exports.SyncBalanceDto = exports.SyncUpdateDto = exports.SyncCreateDto = exports.SyncNewAccountDto = exports.SyncItemDto = void 0;
const class_validator_1 = require("class-validator");
const class_transformer_1 = require("class-transformer");
const statement_format_1 = require("../statement-format");
const line_items_1 = require("../../transactions/line-items");
const TX_TYPES = ['income', 'expense'];
class SyncItemDto {
}
exports.SyncItemDto = SyncItemDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], SyncItemDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    (0, class_validator_1.Max)(statement_format_1.MAX_AMOUNT),
    __metadata("design:type", Number)
], SyncItemDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 4 }),
    (0, class_validator_1.Min)(0.0001),
    (0, class_validator_1.Max)(999999),
    __metadata("design:type", Number)
], SyncItemDto.prototype, "quantity", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SyncItemDto.prototype, "category", void 0);
const KEY_PATTERN = /^new:\d{1,3}$/;
class SyncNewAccountDto {
}
exports.SyncNewAccountDto = SyncNewAccountDto;
__decorate([
    (0, class_validator_1.Matches)(KEY_PATTERN),
    __metadata("design:type", String)
], SyncNewAccountDto.prototype, "key", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], SyncNewAccountDto.prototype, "name", void 0);
__decorate([
    (0, class_validator_1.IsIn)(statement_format_1.NEW_ACCOUNT_TYPES),
    __metadata("design:type", Object)
], SyncNewAccountDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^[A-Z]{3}$/),
    __metadata("design:type", String)
], SyncNewAccountDto.prototype, "currency", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], SyncNewAccountDto.prototype, "bankName", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d{1,4}$/),
    __metadata("design:type", String)
], SyncNewAccountDto.prototype, "accountNumberLast4", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(-statement_format_1.MAX_AMOUNT),
    (0, class_validator_1.Max)(statement_format_1.MAX_AMOUNT),
    __metadata("design:type", Number)
], SyncNewAccountDto.prototype, "openingBalance", void 0);
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/;
class SyncCreateDto {
}
exports.SyncCreateDto = SyncCreateDto;
__decorate([
    (0, class_validator_1.ValidateIf)((o) => !o.newAccountKey),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "accountId", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => !o.accountId),
    (0, class_validator_1.Matches)(KEY_PATTERN),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "newAccountKey", void 0);
__decorate([
    (0, class_validator_1.IsDateString)({ strict: true }),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(TIME_PATTERN),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "time", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    (0, class_validator_1.Max)(statement_format_1.MAX_AMOUNT),
    __metadata("design:type", Number)
], SyncCreateDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsIn)(TX_TYPES),
    __metadata("design:type", Object)
], SyncCreateDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "referenceNumber", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(1000),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "categoryId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(line_items_1.MAX_LINE_ITEMS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncItemDto),
    __metadata("design:type", Array)
], SyncCreateDto.prototype, "items", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "transferAccountId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "existingTransactionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "personGroupId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncCreateDto.prototype, "moveTransactionId", void 0);
class SyncUpdateDto {
}
exports.SyncUpdateDto = SyncUpdateDto;
__decorate([
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncUpdateDto.prototype, "transactionId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)({ strict: true }),
    __metadata("design:type", String)
], SyncUpdateDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(0.01),
    (0, class_validator_1.Max)(statement_format_1.MAX_AMOUNT),
    __metadata("design:type", Number)
], SyncUpdateDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(TX_TYPES),
    __metadata("design:type", Object)
], SyncUpdateDto.prototype, "type", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(line_items_1.MAX_LINE_ITEMS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncItemDto),
    __metadata("design:type", Array)
], SyncUpdateDto.prototype, "items", void 0);
class SyncBalanceDto {
}
exports.SyncBalanceDto = SyncBalanceDto;
__decorate([
    (0, class_validator_1.ValidateIf)((o) => !o.newAccountKey),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SyncBalanceDto.prototype, "accountId", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((o) => !o.accountId),
    (0, class_validator_1.Matches)(KEY_PATTERN),
    __metadata("design:type", String)
], SyncBalanceDto.prototype, "newAccountKey", void 0);
__decorate([
    (0, class_validator_1.IsDateString)({ strict: true }),
    __metadata("design:type", String)
], SyncBalanceDto.prototype, "date", void 0);
__decorate([
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 2 }),
    (0, class_validator_1.Min)(-statement_format_1.MAX_AMOUNT),
    (0, class_validator_1.Max)(statement_format_1.MAX_AMOUNT),
    __metadata("design:type", Number)
], SyncBalanceDto.prototype, "amount", void 0);
class ApplyStatementSyncDto {
}
exports.ApplyStatementSyncDto = ApplyStatementSyncDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], ApplyStatementSyncDto.prototype, "label", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENTS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncNewAccountDto),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "newAccounts", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENT_ROWS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncCreateDto),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "creates", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENT_ROWS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncUpdateDto),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "updates", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENT_ROWS),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "deletes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENT_ROWS * statement_format_1.MAX_STATEMENTS),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "verifiedIds", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENTS),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => SyncBalanceDto),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "balances", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayMaxSize)(statement_format_1.MAX_STATEMENTS),
    (0, class_validator_1.IsUUID)('4', { each: true }),
    __metadata("design:type", Array)
], ApplyStatementSyncDto.prototype, "reconciledAccountIds", void 0);
