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
exports.EmailPreferencesDto = exports.SyncEmailDto = exports.ConnectEmailDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const entities_1 = require("../../../database/entities");
class ConnectEmailDto {
}
exports.ConnectEmailDto = ConnectEmailDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: entities_1.EmailProvider, example: entities_1.EmailProvider.GMAIL }),
    (0, class_validator_1.IsEnum)(entities_1.EmailProvider),
    __metadata("design:type", String)
], ConnectEmailDto.prototype, "provider", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'user@gmail.com' }),
    (0, class_validator_1.IsEmail)(),
    __metadata("design:type", String)
], ConnectEmailDto.prototype, "email", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'oauth_access_token_here' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ConnectEmailDto.prototype, "accessToken", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'oauth_refresh_token_here' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ConnectEmailDto.prototype, "refreshToken", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Date)
], ConnectEmailDto.prototype, "tokenExpiresAt", void 0);
class SyncEmailDto {
}
exports.SyncEmailDto = SyncEmailDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: 'uuid',
        description: 'Connection ID to sync. If not provided, syncs all active connections.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SyncEmailDto.prototype, "connectionId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 7 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SyncEmailDto.prototype, "daysBack", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SyncEmailDto.prototype, "autoExtract", void 0);
class EmailPreferencesDto {
}
exports.EmailPreferencesDto = EmailPreferencesDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], EmailPreferencesDto.prototype, "autoSync", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 30 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], EmailPreferencesDto.prototype, "syncIntervalMinutes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], EmailPreferencesDto.prototype, "notifyOnNewTransactions", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: ['bank', 'receipt', 'invoice'] }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Array)
], EmailPreferencesDto.prototype, "keywords", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], EmailPreferencesDto.prototype, "parseTransactions", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], EmailPreferencesDto.prototype, "parseOrders", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: ['credit_cards@icici.bank.in'],
        description: 'Only sync emails from these sender addresses',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], EmailPreferencesDto.prototype, "filterSenders", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: ['Bank/ICICI Bank'],
        description: 'Only sync emails with these Gmail labels',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], EmailPreferencesDto.prototype, "filterLabels", void 0);
//# sourceMappingURL=email.dto.js.map