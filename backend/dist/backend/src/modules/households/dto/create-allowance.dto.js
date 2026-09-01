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
exports.CreateAllowanceDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const allowance_entity_1 = require("../entities/allowance.entity");
class CreateAllowanceDto {
}
exports.CreateAllowanceDto = CreateAllowanceDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Allowance amount',
        example: 50.0,
        minimum: 0.01,
    }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], CreateAllowanceDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Payment frequency',
        enum: allowance_entity_1.AllowanceFrequency,
        example: allowance_entity_1.AllowanceFrequency.WEEKLY,
    }),
    (0, class_validator_1.IsEnum)(allowance_entity_1.AllowanceFrequency),
    __metadata("design:type", String)
], CreateAllowanceDto.prototype, "frequency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Member ID who receives the allowance',
        example: '123e4567-e89b-12d3-a456-426614174000',
    }),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateAllowanceDto.prototype, "memberId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Description of the allowance',
        example: 'Weekly pocket money',
        maxLength: 200,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(200),
    __metadata("design:type", String)
], CreateAllowanceDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Whether to automatically create transactions',
        example: true,
        default: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateAllowanceDto.prototype, "autoCreate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Account ID for payout (required if autoCreate is true)',
        example: '123e4567-e89b-12d3-a456-426614174001',
    }),
    (0, class_validator_1.ValidateIf)((o) => o.autoCreate === true),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateAllowanceDto.prototype, "payoutAccountId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Start date for the allowance',
        example: '2024-01-01',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Date)
], CreateAllowanceDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Next payment date (calculated if not provided)',
        example: '2024-01-08',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", Date)
], CreateAllowanceDto.prototype, "nextPaymentDate", void 0);
//# sourceMappingURL=create-allowance.dto.js.map