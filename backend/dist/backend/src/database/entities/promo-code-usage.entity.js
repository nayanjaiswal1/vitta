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
exports.PromoCodeUsage = void 0;
const typeorm_1 = require("typeorm");
const base_entity_1 = require("../common/base.entity");
const money_1 = require("../common/money");
const promo_code_entity_1 = require("./promo-code.entity");
const user_entity_1 = require("./user.entity");
let PromoCodeUsage = class PromoCodeUsage extends base_entity_1.BaseEntity {
};
exports.PromoCodeUsage = PromoCodeUsage;
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'promo_code_id' }),
    __metadata("design:type", String)
], PromoCodeUsage.prototype, "promoCodeId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => promo_code_entity_1.PromoCode, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'promo_code_id' }),
    __metadata("design:type", promo_code_entity_1.PromoCode)
], PromoCodeUsage.prototype, "promoCode", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', name: 'user_id' }),
    __metadata("design:type", String)
], PromoCodeUsage.prototype, "userId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => user_entity_1.User, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'user_id' }),
    __metadata("design:type", user_entity_1.User)
], PromoCodeUsage.prototype, "user", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], PromoCodeUsage.prototype, "discountApplied", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], PromoCodeUsage.prototype, "originalAmount", void 0);
__decorate([
    (0, money_1.MoneyColumn)(),
    __metadata("design:type", Number)
], PromoCodeUsage.prototype, "finalAmount", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'char', length: 3, default: 'USD' }),
    __metadata("design:type", String)
], PromoCodeUsage.prototype, "currency", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'uuid', nullable: true, name: 'invoice_id' }),
    __metadata("design:type", String)
], PromoCodeUsage.prototype, "invoiceId", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: 'jsonb', nullable: true }),
    __metadata("design:type", Object)
], PromoCodeUsage.prototype, "metadata", void 0);
exports.PromoCodeUsage = PromoCodeUsage = __decorate([
    (0, typeorm_1.Entity)({ name: 'promo_code_usages' }),
    (0, typeorm_1.Index)(['promoCodeId', 'userId']),
    (0, typeorm_1.Check)(`"discount_applied" >= 0 AND "original_amount" >= 0 AND "final_amount" >= 0`)
], PromoCodeUsage);
//# sourceMappingURL=promo-code-usage.entity.js.map