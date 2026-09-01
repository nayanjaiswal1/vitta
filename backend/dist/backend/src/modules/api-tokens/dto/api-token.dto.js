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
exports.ApiTokenListResponseDto = exports.ApiTokenResponseDto = exports.UpdateApiTokenDto = exports.CreateApiTokenDto = exports.TokenScope = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
const entities_1 = require("../../../database/entities");
Object.defineProperty(exports, "TokenScope", { enumerable: true, get: function () { return entities_1.ApiTokenScope; } });
class CreateApiTokenDto {
}
exports.CreateApiTokenDto = CreateApiTokenDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Name for the API token', example: 'My AI Agent Token' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MinLength)(1),
    __metadata("design:type", String)
], CreateApiTokenDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Scopes for the token',
        enum: entities_1.ApiTokenScope,
        isArray: true,
        example: [entities_1.ApiTokenScope.READ, entities_1.ApiTokenScope.WRITE],
    }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsEnum)(entities_1.ApiTokenScope, { each: true }),
    __metadata("design:type", Array)
], CreateApiTokenDto.prototype, "scopes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Token expiration date',
        example: '2025-12-31T23:59:59Z',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateApiTokenDto.prototype, "expiresAt", void 0);
class UpdateApiTokenDto {
}
exports.UpdateApiTokenDto = UpdateApiTokenDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Updated name for the token' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateApiTokenDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        description: 'Updated scopes',
        enum: entities_1.ApiTokenScope,
        isArray: true,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.IsEnum)(entities_1.ApiTokenScope, { each: true }),
    __metadata("design:type", Array)
], UpdateApiTokenDto.prototype, "scopes", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Updated expiration date' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateApiTokenDto.prototype, "expiresAt", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Whether the token is active (false = revoke)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateApiTokenDto.prototype, "isActive", void 0);
class ApiTokenResponseDto {
}
exports.ApiTokenResponseDto = ApiTokenResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], ApiTokenResponseDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], ApiTokenResponseDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Raw token value - only shown on creation' }),
    __metadata("design:type", String)
], ApiTokenResponseDto.prototype, "token", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", String)
], ApiTokenResponseDto.prototype, "tokenPrefix", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: entities_1.ApiTokenScope, isArray: true }),
    __metadata("design:type", Array)
], ApiTokenResponseDto.prototype, "scopes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], ApiTokenResponseDto.prototype, "expiresAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Active when revokedAt is null' }),
    __metadata("design:type", Boolean)
], ApiTokenResponseDto.prototype, "isActive", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], ApiTokenResponseDto.prototype, "lastUsedAt", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Date)
], ApiTokenResponseDto.prototype, "createdAt", void 0);
class ApiTokenListResponseDto {
}
exports.ApiTokenListResponseDto = ApiTokenListResponseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ type: [ApiTokenResponseDto] }),
    __metadata("design:type", Array)
], ApiTokenListResponseDto.prototype, "tokens", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    __metadata("design:type", Number)
], ApiTokenListResponseDto.prototype, "total", void 0);
//# sourceMappingURL=api-token.dto.js.map