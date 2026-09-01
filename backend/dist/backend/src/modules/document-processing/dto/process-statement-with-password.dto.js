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
exports.StatementPasswordAttemptResult = exports.RetryStatementPasswordDto = exports.ProcessStatementWithPasswordDto = exports.StatementProcessingMethod = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const entities_1 = require("../../../database/entities");
var StatementProcessingMethod;
(function (StatementProcessingMethod) {
    StatementProcessingMethod["AUTO"] = "auto";
    StatementProcessingMethod["REGEX"] = "regex";
    StatementProcessingMethod["AI"] = "ai";
})(StatementProcessingMethod || (exports.StatementProcessingMethod = StatementProcessingMethod = {}));
class ProcessStatementWithPasswordDto {
}
exports.ProcessStatementWithPasswordDto = ProcessStatementWithPasswordDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Password for password-protected PDF',
        example: 'JohnDoe1990',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ProcessStatementWithPasswordDto.prototype, "password", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Remember this password for future uploads on this account',
        default: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ProcessStatementWithPasswordDto.prototype, "rememberPassword", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Account ID to associate with this statement (for password storage)',
        example: '550e8400-e29b-41d4-a716-446655440000',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], ProcessStatementWithPasswordDto.prototype, "accountId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Auto-generate passwords from user data (name, DOB) and attempt unlock',
        default: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ProcessStatementWithPasswordDto.prototype, "autoGeneratePasswords", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Processing method to use',
        enum: StatementProcessingMethod,
        default: StatementProcessingMethod.AI,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(StatementProcessingMethod),
    __metadata("design:type", String)
], ProcessStatementWithPasswordDto.prototype, "processingMethod", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Preferred AI provider when AI parsing is used',
        enum: [entities_1.DocumentProcessingProvider.OPENAI, entities_1.DocumentProcessingProvider.GEMINI],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.DocumentProcessingProvider),
    __metadata("design:type", String)
], ProcessStatementWithPasswordDto.prototype, "aiProvider", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Store extraction data for future model training',
        default: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ProcessStatementWithPasswordDto.prototype, "storeTrainingData", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Additional password hints (e.g., account holder name, custom passwords)',
        example: ['JohnSmith', 'MyBank123'],
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], ProcessStatementWithPasswordDto.prototype, "passwordHints", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Bypass wrong-account validation after explicit user confirmation',
        default: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ProcessStatementWithPasswordDto.prototype, "overrideWrongAccount", void 0);
class RetryStatementPasswordDto {
}
exports.RetryStatementPasswordDto = RetryStatementPasswordDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Password to try for unlocking the PDF',
        example: 'JohnDoe1990',
    }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RetryStatementPasswordDto.prototype, "passwordHash", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Remember this password for future uploads',
        default: false,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], RetryStatementPasswordDto.prototype, "rememberPassword", void 0);
class StatementPasswordAttemptResult {
}
exports.StatementPasswordAttemptResult = StatementPasswordAttemptResult;
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Whether unlock was successful',
    }),
    __metadata("design:type", Boolean)
], StatementPasswordAttemptResult.prototype, "success", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Number of passwords attempted',
    }),
    __metadata("design:type", Number)
], StatementPasswordAttemptResult.prototype, "attemptsCount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Password that successfully unlocked the PDF (masked)',
    }),
    __metadata("design:type", String)
], StatementPasswordAttemptResult.prototype, "passwordUsed", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Error message if all attempts failed',
    }),
    __metadata("design:type", String)
], StatementPasswordAttemptResult.prototype, "error", void 0);
//# sourceMappingURL=process-statement-with-password.dto.js.map