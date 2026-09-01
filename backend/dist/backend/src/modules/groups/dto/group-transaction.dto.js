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
exports.SettleUpDto = exports.UpdateGroupTransactionDto = exports.CreateGroupTransactionDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const entities_1 = require("../../../database/entities");
const SplitType = entities_1.LedgerSplitType;
class CreateGroupTransactionDto {
}
exports.CreateGroupTransactionDto = CreateGroupTransactionDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'Dinner at restaurant' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 120.5 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateGroupTransactionDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: '2025-01-15' }),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "date", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'user-uuid' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "paidBy", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        enum: SplitType,
        example: SplitType.EQUAL,
        description: 'How to split the expense: equal, custom, percentage, or shares',
    }),
    (0, class_validator_1.IsEnum)(SplitType),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "splitType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        example: { 'user1-uuid': 40.17, 'user2-uuid': 40.17, 'user3-uuid': 40.16 },
        description: 'Amount owed by each member. For equal split, calculated automatically. For custom, provide specific amounts.',
    }),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], CreateGroupTransactionDto.prototype, "splits", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Shared dinner expense' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: ['receipt.jpg'] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateGroupTransactionDto.prototype, "attachments", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateGroupTransactionDto.prototype, "categoryId", void 0);
class UpdateGroupTransactionDto {
}
exports.UpdateGroupTransactionDto = UpdateGroupTransactionDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateGroupTransactionDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], UpdateGroupTransactionDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateGroupTransactionDto.prototype, "date", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], UpdateGroupTransactionDto.prototype, "splits", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateGroupTransactionDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateGroupTransactionDto.prototype, "isSettlement", void 0);
class SettleUpDto {
}
exports.SettleUpDto = SettleUpDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'user1-uuid' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SettleUpDto.prototype, "fromUserId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'user2-uuid' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SettleUpDto.prototype, "toUserId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 50.0 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], SettleUpDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2025-01-20' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], SettleUpDto.prototype, "date", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Settled via cash' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SettleUpDto.prototype, "notes", void 0);
//# sourceMappingURL=group-transaction.dto.js.map