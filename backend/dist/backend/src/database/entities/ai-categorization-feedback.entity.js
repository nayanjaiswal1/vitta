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
exports.AiCategorizationFeedback = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const category_entity_1 = require("./category.entity");
const transaction_entity_1 = require("./transaction.entity");
const user_entity_1 = require("./user.entity");
let AiCategorizationFeedback = class AiCategorizationFeedback extends base_entity_1.BaseEntity {
};
exports.AiCategorizationFeedback = AiCategorizationFeedback;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], AiCategorizationFeedback.prototype, "user", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'transaction_id' }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "transactionId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => transaction_entity_1.Transaction, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'transaction_id' }),
    __metadata("design:type", transaction_entity_1.Transaction)
], AiCategorizationFeedback.prototype, "transaction", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'suggested_category_id' }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "suggestedCategoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'suggested_category_id' }),
    __metadata("design:type", category_entity_1.Category)
], AiCategorizationFeedback.prototype, "suggestedCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'accepted_category_id' }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "acceptedCategoryId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => category_entity_1.Category, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'accepted_category_id' }),
    __metadata("design:type", category_entity_1.Category)
], AiCategorizationFeedback.prototype, "acceptedCategory", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.AICategorizationFeedbackKind,
        enumName: 'ai_categorization_feedback_kind',
    }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'numeric',
        precision: 5,
        scale: 4,
        nullable: true,
        transformer: transformers_1.numericTransformer,
    }),
    __metadata("design:type", Number)
], AiCategorizationFeedback.prototype, "confidence", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], AiCategorizationFeedback.prototype, "notes", void 0);
exports.AiCategorizationFeedback = AiCategorizationFeedback = __decorate([
    (0, typeorm_1.Entity)({ name: 'ai_categorization_feedback' }),
    (0, typeorm_1.Index)(['userId', 'createdAt']),
    (0, typeorm_1.Index)(['transactionId'])
], AiCategorizationFeedback);
//# sourceMappingURL=ai-categorization-feedback.entity.js.map