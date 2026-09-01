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
exports.MarkNotDuplicateDto = exports.MergeTransactionsDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
class MergeTransactionsDto {
}
exports.MergeTransactionsDto = MergeTransactionsDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: ['uuid1', 'uuid2', 'uuid3'],
        description: 'Array of transaction IDs to merge into the primary transaction',
    }),
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ArrayNotEmpty)(),
    (0, class_validator_1.IsString)({ each: true }),
    __metadata("design:type", Array)
], MergeTransactionsDto.prototype, "duplicateIds", void 0);
class MarkNotDuplicateDto {
}
exports.MarkNotDuplicateDto = MarkNotDuplicateDto;
__decorate([
    (0, swagger_1.ApiProperty)({
        example: 'uuid',
        description: 'ID of the transaction to mark as not a duplicate',
    }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MarkNotDuplicateDto.prototype, "comparedWithId", void 0);
//# sourceMappingURL=merge-transactions.dto.js.map