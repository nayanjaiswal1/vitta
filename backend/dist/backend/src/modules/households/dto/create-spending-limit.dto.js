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
exports.CreateSpendingLimitDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const spending_limit_entity_1 = require("../entities/spending-limit.entity");
class CreateSpendingLimitDto {
}
exports.CreateSpendingLimitDto = CreateSpendingLimitDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Spending limit amount',
        example: 500.0,
        minimum: 0.01,
    }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateSpendingLimitDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Time period for the limit',
        enum: spending_limit_entity_1.LimitPeriod,
        example: spending_limit_entity_1.LimitPeriod.MONTHLY,
    }),
    (0, class_validator_1.IsEnum)(spending_limit_entity_1.LimitPeriod),
    __metadata("design:type", String)
], CreateSpendingLimitDto.prototype, "period", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'How strictly to enforce the limit',
        enum: spending_limit_entity_1.LimitType,
        example: spending_limit_entity_1.LimitType.SOFT,
    }),
    (0, class_validator_1.IsEnum)(spending_limit_entity_1.LimitType),
    __metadata("design:type", String)
], CreateSpendingLimitDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Category ID to limit (optional)',
        example: '123e4567-e89b-12d3-a456-426614174000',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSpendingLimitDto.prototype, "categoryId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Account ID to limit (optional)',
        example: '123e4567-e89b-12d3-a456-426614174001',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSpendingLimitDto.prototype, "accountId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Member ID to limit (optional)',
        example: '123e4567-e89b-12d3-a456-426614174002',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSpendingLimitDto.prototype, "memberId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Notification threshold percentage (0-100)',
        example: 80,
        minimum: 0,
        maximum: 100,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Number)
], CreateSpendingLimitDto.prototype, "notificationThreshold", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Start date (required if period is CUSTOM)',
        example: '2024-01-01',
    }),
    (0, class_validator_1.ValidateIf)((o) => o.period === spending_limit_entity_1.LimitPeriod.CUSTOM),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Date)
], CreateSpendingLimitDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'End date (required if period is CUSTOM)',
        example: '2024-12-31',
    }),
    (0, class_validator_1.ValidateIf)((o) => o.period === spending_limit_entity_1.LimitPeriod.CUSTOM),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Date)
], CreateSpendingLimitDto.prototype, "endDate", void 0);
//# sourceMappingURL=create-spending-limit.dto.js.map