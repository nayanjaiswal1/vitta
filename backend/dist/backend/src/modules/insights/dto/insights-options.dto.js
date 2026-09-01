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
exports.InsightsOptionsDto = exports.InsightType = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
var InsightType;
(function (InsightType) {
    InsightType["SPENDING"] = "spending";
    InsightType["BUDGET"] = "budget";
    InsightType["SAVINGS"] = "savings";
    InsightType["ANOMALY"] = "anomaly";
    InsightType["TREND"] = "trend";
    InsightType["HEALTH"] = "health";
    InsightType["PREDICTION"] = "prediction";
})(InsightType || (exports.InsightType = InsightType = {}));
class InsightsOptionsDto {
}
exports.InsightsOptionsDto = InsightsOptionsDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Start date for insights analysis (ISO format)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], InsightsOptionsDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'End date for insights analysis (ISO format)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], InsightsOptionsDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Types of insights to generate',
        enum: InsightType,
        isArray: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsEnum)(InsightType, { each: true }),
    __metadata("design:type", Array)
], InsightsOptionsDto.prototype, "types", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Use AI for advanced insights' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], InsightsOptionsDto.prototype, "useAI", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Include predictions' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], InsightsOptionsDto.prototype, "includePredictions", void 0);
//# sourceMappingURL=insights-options.dto.js.map