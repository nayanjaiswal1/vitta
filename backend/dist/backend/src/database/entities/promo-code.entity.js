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
exports.PromoCode = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const transformers_1 = require("../common/transformers");
const enums_1 = require("./enums");
const user_entity_1 = require("./user.entity");
let PromoCode = class PromoCode extends base_entity_1.BaseEntity {
};
exports.PromoCode = PromoCode;
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64 }),
    __metadata("design:type", String)
], PromoCode.prototype, "code", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'enum', enum: enums_1.PromoCodeKind, enumName: 'promo_code_kind' }),
    __metadata("design:type", String)
], PromoCode.prototype, "kind", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'numeric',
        precision: 19,
        scale: 4,
        nullable: true,
        name: 'discount_value',
        transformer: transformers_1.numericTransformer,
    }),
    __metadata("design:type", Number)
], PromoCode.prototype, "discountValue", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'free_trial_days' }),
    __metadata("design:type", Number)
], PromoCode.prototype, "freeTrialDays", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], PromoCode.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'max_uses' }),
    __metadata("design:type", Number)
], PromoCode.prototype, "maxUses", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'current_uses' }),
    __metadata("design:type", Number)
], PromoCode.prototype, "currentUses", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', nullable: true, name: 'max_uses_per_user' }),
    __metadata("design:type", Number)
], PromoCode.prototype, "maxUsesPerUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'valid_from' }),
    __metadata("design:type", Date)
], PromoCode.prototype, "validFrom", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'timestamptz', nullable: true, name: 'valid_until' }),
    __metadata("design:type", Date)
], PromoCode.prototype, "validUntil", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ nullable: true, comment: 'Minimum purchase amount in the promo currency' }),
    __metadata("design:type", Number)
], PromoCode.prototype, "minimumPurchaseAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.SubscriptionTier,
        array: true,
        default: '{}',
        enumName: 'subscription_tier',
        name: 'applicable_tiers',
    }),
    __metadata("design:type", Array)
], PromoCode.prototype, "applicableTiers", void 0);
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.PromoCodeStatus,
        default: enums_1.PromoCodeStatus.ACTIVE,
        enumName: 'promo_code_status',
    }),
    __metadata("design:type", String)
], PromoCode.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'created_by_user_id' }),
    __metadata("design:type", String)
], PromoCode.prototype, "createdByUserId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'SET NULL', nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: 'created_by_user_id' }),
    __metadata("design:type", user_entity_1.User)
], PromoCode.prototype, "createdByUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], PromoCode.prototype, "metadata", void 0);
exports.PromoCode = PromoCode = __decorate([
    (0, typeorm_1.Entity)({ name: 'promo_codes' }),
    (0, typeorm_1.Index)(['code'], { unique: true }),
    (0, typeorm_1.Index)(['status', 'validUntil']),
    (0, typeorm_1.Check)(`"max_uses" IS NULL OR "max_uses" > 0`),
    (0, typeorm_1.Check)(`"max_uses_per_user" IS NULL OR "max_uses_per_user" > 0`),
    (0, typeorm_1.Check)(`"current_uses" >= 0`),
    (0, typeorm_1.Check)(`"free_trial_days" IS NULL OR "free_trial_days" >= 0`),
    (0, typeorm_1.Check)(`"discount_value" IS NULL OR "discount_value" >= 0`),
    (0, typeorm_1.Check)(`"minimum_purchase_amount" IS NULL OR "minimum_purchase_amount" >= 0`)
], PromoCode);
//# sourceMappingURL=promo-code.entity.js.map