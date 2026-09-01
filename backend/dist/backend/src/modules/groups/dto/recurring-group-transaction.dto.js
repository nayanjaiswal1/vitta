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
exports.UpdateRecurringGroupTransactionDto = exports.CreateRecurringGroupTransactionDto = void 0;
const class_validator_1 = require("class-validator");
const entities_1 = require("../../../database/entities");
const SplitType = entities_1.LedgerSplitType;
const RecurrenceFrequency = {};
class CreateRecurringGroupTransactionDto {
}
exports.CreateRecurringGroupTransactionDto = CreateRecurringGroupTransactionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateRecurringGroupTransactionDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "paidBy", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(SplitType),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "splitType", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreateRecurringGroupTransactionDto.prototype, "splits", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "categoryId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(RecurrenceFrequency),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "frequency", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "startDate", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], CreateRecurringGroupTransactionDto.prototype, "endDate", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], CreateRecurringGroupTransactionDto.prototype, "maxOccurrences", void 0);
class UpdateRecurringGroupTransactionDto {
}
exports.UpdateRecurringGroupTransactionDto = UpdateRecurringGroupTransactionDto;
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "description", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], UpdateRecurringGroupTransactionDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "paidBy", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(SplitType),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "splitType", void 0);
__decorate([
    (0, class_validator_1.IsObject)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Object)
], UpdateRecurringGroupTransactionDto.prototype, "splits", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "categoryId", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(RecurrenceFrequency),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "frequency", void 0);
__decorate([
    (0, class_validator_1.IsDateString)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "endDate", void 0);
__decorate([
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], UpdateRecurringGroupTransactionDto.prototype, "maxOccurrences", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(entities_1.RecurrenceStatus),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", String)
], UpdateRecurringGroupTransactionDto.prototype, "status", void 0);
//# sourceMappingURL=recurring-group-transaction.dto.js.map