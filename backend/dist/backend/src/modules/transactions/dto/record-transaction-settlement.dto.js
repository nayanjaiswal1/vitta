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
exports.RecordTransactionSettlementDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class RecordTransactionSettlementDto {
}
exports.RecordTransactionSettlementDto = RecordTransactionSettlementDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Participant paying down their balance' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordTransactionSettlementDto.prototype, "fromParticipantId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Participant receiving the settlement payment' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordTransactionSettlementDto.prototype, "toParticipantId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Settlement amount', minimum: 0.01 }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0.01),
    __metadata("design:type", Number)
], RecordTransactionSettlementDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Optional settlement note' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordTransactionSettlementDto.prototype, "note", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ description: 'Settlement recorded timestamp as ISO string' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], RecordTransactionSettlementDto.prototype, "recordedAt", void 0);
//# sourceMappingURL=record-transaction-settlement.dto.js.map