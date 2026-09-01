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
exports.GetImportHistoryDto = exports.ConfirmImportDto = exports.ParseFileDto = exports.CreateImportDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
const entities_1 = require("../../../database/entities");
const ImportType = entities_1.ImportSourceKind;
class CreateImportDto {
}
exports.CreateImportDto = CreateImportDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ImportType, example: ImportType.CSV }),
    (0, class_validator_1.IsEnum)(ImportType),
    __metadata("design:type", String)
], CreateImportDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'bank-statement-jan-2025.csv' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateImportDto.prototype, "fileName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'Monthly bank statement import' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateImportDto.prototype, "description", void 0);
class ParseFileDto {
}
exports.ParseFileDto = ParseFileDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'data:text/csv;base64,...' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParseFileDto.prototype, "fileContent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ImportType, example: ImportType.CSV }),
    (0, class_validator_1.IsEnum)(ImportType),
    __metadata("design:type", String)
], ParseFileDto.prototype, "fileType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({
        example: {
            dateColumn: 'Date',
            descriptionColumn: 'Description',
            amountColumn: 'Amount',
            dateFormat: 'MM/DD/YYYY',
        },
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], ParseFileDto.prototype, "mappingConfig", void 0);
class ConfirmImportDto {
}
exports.ConfirmImportDto = ConfirmImportDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'uuid' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ConfirmImportDto.prototype, "importId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        type: [Object],
        example: [{ date: '2025-01-15', description: 'Coffee', amount: 5.5 }],
    }),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ConfirmImportDto.prototype, "transactions", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: 'uuid' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ConfirmImportDto.prototype, "defaultAccountId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ example: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ConfirmImportDto.prototype, "autoCategorize", void 0);
class GetImportHistoryDto {
}
exports.GetImportHistoryDto = GetImportHistoryDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: entities_1.ImportStatus }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.ImportStatus),
    __metadata("design:type", String)
], GetImportHistoryDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ enum: ImportType }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(ImportType),
    __metadata("design:type", String)
], GetImportHistoryDto.prototype, "type", void 0);
//# sourceMappingURL=import.dto.js.map