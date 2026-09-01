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
exports.TransactionPattern = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const category_entity_1 = require("./category.entity");
const user_entity_1 = require("./user.entity");
let TransactionPattern = class TransactionPattern extends base_entity_1.SoftDeletableEntity {
};
exports.TransactionPattern = TransactionPattern;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], TransactionPattern.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255 }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'text',
        array: true,
        default: () => "'{}'::text[]",
        name: 'keywords',
    }),
    __metadata("design:type", Array)
], TransactionPattern.prototype, "keywords", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'merchant_name' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "merchantName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120, nullable: true, name: 'merchant_pattern' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "merchantPattern", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'suggested_category_id' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "suggestedCategoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'suggested_category_id' }),
    __metadata("design:type", category_entity_1.Category)
], TransactionPattern.prototype, "suggestedCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 20, nullable: true, name: 'suggested_type' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "suggestedType", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'suggested_account_id' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "suggestedAccountId", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'uuid',
        array: true,
        default: () => "'{}'::uuid[]",
        name: 'suggested_tag_ids',
    }),
    __metadata("design:type", Array)
], TransactionPattern.prototype, "suggestedTagIds", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 255, nullable: true, name: 'suggested_location' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "suggestedLocation", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true, name: 'suggested_notes' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "suggestedNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 19, scale: 4, nullable: true, name: 'average_amount' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "averageAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 19, scale: 4, nullable: true, name: 'last_amount' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "lastAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'match_count' }),
    __metadata("design:type", Number)
], TransactionPattern.prototype, "matchCount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'numeric', precision: 5, scale: 2, default: 50, name: 'confidence' }),
    __metadata("design:type", String)
], TransactionPattern.prototype, "confidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_auto_learned' }),
    __metadata("design:type", Boolean)
], TransactionPattern.prototype, "isAutoLearned", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], TransactionPattern.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'last_used_at' }),
    __metadata("design:type", Date)
], TransactionPattern.prototype, "lastUsedAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'first_used_at' }),
    __metadata("design:type", Date)
], TransactionPattern.prototype, "firstUsedAt", void 0);
exports.TransactionPattern = TransactionPattern = __decorate([
    (0, typeorm_1.Entity)({ name: 'transaction_patterns' }),
    (0, typeorm_1.Index)(['userId']),
    (0, typeorm_1.Index)(['userId', 'isActive'])
], TransactionPattern);
//# sourceMappingURL=transaction-pattern.entity.js.map