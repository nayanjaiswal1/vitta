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
exports.SalaryFlowQueryDto = exports.AccountAnalyticsQueryDto = exports.CategoryAnalyticsQueryDto = exports.DateRangeQueryDto = exports.DateRangePreset = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
var DateRangePreset;
(function (DateRangePreset) {
    DateRangePreset["THIS_MONTH"] = "this_month";
    DateRangePreset["LAST_MONTH"] = "last_month";
    DateRangePreset["THIS_QUARTER"] = "this_quarter";
    DateRangePreset["LAST_QUARTER"] = "last_quarter";
    DateRangePreset["THIS_YEAR"] = "this_year";
    DateRangePreset["LAST_YEAR"] = "last_year";
    DateRangePreset["LAST_30_DAYS"] = "last_30_days";
    DateRangePreset["LAST_90_DAYS"] = "last_90_days";
    DateRangePreset["LAST_365_DAYS"] = "last_365_days";
    DateRangePreset["CUSTOM"] = "custom";
})(DateRangePreset || (exports.DateRangePreset = DateRangePreset = {}));
class DateRangeQueryDto {
}
exports.DateRangeQueryDto = DateRangeQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: DateRangePreset, example: DateRangePreset.THIS_MONTH }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(DateRangePreset),
    __metadata("design:type", String)
], DateRangeQueryDto.prototype, "preset", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2025-01-01' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], DateRangeQueryDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: '2025-01-31' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], DateRangeQueryDto.prototype, "endDate", void 0);
class CategoryAnalyticsQueryDto extends DateRangeQueryDto {
}
exports.CategoryAnalyticsQueryDto = CategoryAnalyticsQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CategoryAnalyticsQueryDto.prototype, "categoryId", void 0);
class AccountAnalyticsQueryDto extends DateRangeQueryDto {
}
exports.AccountAnalyticsQueryDto = AccountAnalyticsQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], AccountAnalyticsQueryDto.prototype, "accountId", void 0);
class SalaryFlowQueryDto {
}
exports.SalaryFlowQueryDto = SalaryFlowQueryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Month (YYYY-MM); defaults to the current month',
        example: '2026-09',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.Matches)(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month must be YYYY-MM' }),
    __metadata("design:type", String)
], SalaryFlowQueryDto.prototype, "month", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Salary account; defaults to the account that received the most income that month',
        format: 'uuid',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)('4'),
    __metadata("design:type", String)
], SalaryFlowQueryDto.prototype, "accountId", void 0);
