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
exports.EnrichedMessageDto = exports.LinkedEntityDto = exports.ParsedMessageDto = exports.ExtractedEntity = exports.SplitMethod = exports.TransactionType = exports.MessageIntent = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
var MessageIntent;
(function (MessageIntent) {
    MessageIntent["CREATE_TRANSACTION"] = "create_transaction";
    MessageIntent["QUERY"] = "query";
    MessageIntent["ANALYSIS"] = "analysis";
    MessageIntent["GROUP_OPERATION"] = "group_operation";
    MessageIntent["SETTINGS"] = "settings";
    MessageIntent["HELP"] = "help";
    MessageIntent["UNKNOWN"] = "unknown";
})(MessageIntent || (exports.MessageIntent = MessageIntent = {}));
var TransactionType;
(function (TransactionType) {
    TransactionType["EXPENSE"] = "expense";
    TransactionType["INCOME"] = "income";
    TransactionType["TRANSFER"] = "transfer";
    TransactionType["GROUP_EXPENSE"] = "group_expense";
})(TransactionType || (exports.TransactionType = TransactionType = {}));
var SplitMethod;
(function (SplitMethod) {
    SplitMethod["EQUAL"] = "equal";
    SplitMethod["CUSTOM"] = "custom";
    SplitMethod["PERCENTAGE"] = "percentage";
    SplitMethod["SHARES"] = "shares";
    SplitMethod["FULL"] = "full";
})(SplitMethod || (exports.SplitMethod = SplitMethod = {}));
class ExtractedEntity {
}
exports.ExtractedEntity = ExtractedEntity;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Type of entity' }),
    __metadata("design:type", String)
], ExtractedEntity.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Raw value as appeared in message' }),
    __metadata("design:type", String)
], ExtractedEntity.prototype, "raw", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Normalized/resolved value' }),
    __metadata("design:type", Object)
], ExtractedEntity.prototype, "value", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Position in original message' }),
    __metadata("design:type", Object)
], ExtractedEntity.prototype, "position", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Confidence score 0-1' }),
    __metadata("design:type", Number)
], ExtractedEntity.prototype, "confidence", void 0);
class ParsedMessageDto {
}
exports.ParsedMessageDto = ParsedMessageDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Original user message' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsNotEmpty)(),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "originalMessage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detected intent', enum: MessageIntent }),
    (0, class_validator_1.IsEnum)(MessageIntent),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "intent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Transaction type if intent is create_transaction',
        enum: TransactionType,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(TransactionType),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "transactionType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Extracted amount' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], ParsedMessageDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Currency symbol or code' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detected description/note' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Extracted @mentions (usernames, group names, contact names)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ParsedMessageDto.prototype, "mentions", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Extracted #hashtags (tags)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ParsedMessageDto.prototype, "hashtags", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detected split method', enum: SplitMethod }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(SplitMethod),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "splitMethod", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Detected date/time' }),
    (0, class_validator_1.IsOptional)(),
    __metadata("design:type", Date)
], ParsedMessageDto.prototype, "date", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Natural language date expression' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "dateExpression", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Referenced account name or alias' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ParsedMessageDto.prototype, "accountReference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'All extracted entities' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], ParsedMessageDto.prototype, "entities", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Confidence score for the overall parse (0-1)' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], ParsedMessageDto.prototype, "confidence", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Additional metadata' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], ParsedMessageDto.prototype, "metadata", void 0);
class LinkedEntityDto {
}
exports.LinkedEntityDto = LinkedEntityDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Type of entity' }),
    __metadata("design:type", String)
], LinkedEntityDto.prototype, "type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Entity ID in database' }),
    __metadata("design:type", String)
], LinkedEntityDto.prototype, "id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Display name' }),
    __metadata("design:type", String)
], LinkedEntityDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Original reference in message' }),
    __metadata("design:type", String)
], LinkedEntityDto.prototype, "originalReference", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Match confidence 0-1' }),
    __metadata("design:type", Number)
], LinkedEntityDto.prototype, "confidence", void 0);
class EnrichedMessageDto extends ParsedMessageDto {
}
exports.EnrichedMessageDto = EnrichedMessageDto;
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Linked entities with database IDs' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], EnrichedMessageDto.prototype, "linkedEntities", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Resolved account ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], EnrichedMessageDto.prototype, "accountId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Resolved category ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], EnrichedMessageDto.prototype, "categoryId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Resolved tag IDs' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], EnrichedMessageDto.prototype, "tagIds", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Resolved group ID' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], EnrichedMessageDto.prototype, "groupId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Resolved participant user IDs' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], EnrichedMessageDto.prototype, "participantIds", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ description: 'Conversation context used' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsObject)(),
    __metadata("design:type", Object)
], EnrichedMessageDto.prototype, "context", void 0);
//# sourceMappingURL=parsed-message.dto.js.map