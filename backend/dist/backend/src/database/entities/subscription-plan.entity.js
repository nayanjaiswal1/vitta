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
exports.SubscriptionPlan = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const enums_1 = require("./enums");
let SubscriptionPlan = class SubscriptionPlan extends base_entity_1.BaseEntity {
};
exports.SubscriptionPlan = SubscriptionPlan;
__decorate([
    (0, typeorm_1.Column)({
        type: 'enum',
        enum: enums_1.SubscriptionTier,
        enumName: 'subscription_tier',
    }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "tier", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 120 }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "name", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', nullable: true }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "description", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'Monthly retail price' }),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "monthlyPrice", void 0);
__decorate([
    (0, money_1.MoneyColumn)({ comment: 'Yearly retail price' }),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "yearlyPrice", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], SubscriptionPlan.prototype, "limits", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'text', array: true, default: () => "'{}'::text[]" }),
    __metadata("design:type", Array)
], SubscriptionPlan.prototype, "features", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: true, name: 'is_active' }),
    __metadata("design:type", Boolean)
], SubscriptionPlan.prototype, "isActive", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'boolean', default: false, name: 'is_popular' }),
    __metadata("design:type", Boolean)
], SubscriptionPlan.prototype, "isPopular", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'int', default: 0, name: 'sort_order' }),
    __metadata("design:type", Number)
], SubscriptionPlan.prototype, "sortOrder", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'stripe_monthly_price_id' }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "stripeMonthlyPriceId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'varchar', length: 64, nullable: true, name: 'stripe_yearly_price_id' }),
    __metadata("design:type", String)
], SubscriptionPlan.prototype, "stripeYearlyPriceId", void 0);
exports.SubscriptionPlan = SubscriptionPlan = __decorate([
    (0, typeorm_1.Entity)({ name: 'subscription_plans' }),
    (0, typeorm_1.Index)(['tier'], { unique: true }),
    (0, typeorm_1.Check)(`"monthly_price" >= 0 AND "yearly_price" >= 0`),
    (0, typeorm_1.Check)(`"currency" = upper("currency") AND length("currency") = 3`)
], SubscriptionPlan);
//# sourceMappingURL=subscription-plan.entity.js.map