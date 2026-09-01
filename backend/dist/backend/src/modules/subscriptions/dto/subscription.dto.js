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
exports.ApplyPromoCodeDto = exports.UpdatePaymentMethodDto = exports.ReactivateSubscriptionDto = exports.CancelSubscriptionDto = exports.UpgradeSubscriptionDto = void 0;
const class_validator_1 = require("class-validator");
const entities_1 = require("../../../database/entities");
class UpgradeSubscriptionDto {
}
exports.UpgradeSubscriptionDto = UpgradeSubscriptionDto;
__decorate([
    (0, class_validator_1.IsEnum)(entities_1.SubscriptionTier),
    __metadata("design:type", String)
], UpgradeSubscriptionDto.prototype, "tier", void 0);
__decorate([
    (0, class_validator_1.IsEnum)(entities_1.BillingCycle),
    __metadata("design:type", String)
], UpgradeSubscriptionDto.prototype, "billingCycle", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpgradeSubscriptionDto.prototype, "paymentMethodId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpgradeSubscriptionDto.prototype, "promoCode", void 0);
class CancelSubscriptionDto {
}
exports.CancelSubscriptionDto = CancelSubscriptionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CancelSubscriptionDto.prototype, "cancelAtPeriodEnd", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CancelSubscriptionDto.prototype, "reason", void 0);
class ReactivateSubscriptionDto {
}
exports.ReactivateSubscriptionDto = ReactivateSubscriptionDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.BillingCycle),
    __metadata("design:type", String)
], ReactivateSubscriptionDto.prototype, "billingCycle", void 0);
class UpdatePaymentMethodDto {
}
exports.UpdatePaymentMethodDto = UpdatePaymentMethodDto;
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdatePaymentMethodDto.prototype, "paymentMethodId", void 0);
class ApplyPromoCodeDto {
}
exports.ApplyPromoCodeDto = ApplyPromoCodeDto;
__decorate([
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ApplyPromoCodeDto.prototype, "code", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], ApplyPromoCodeDto.prototype, "amount", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(entities_1.SubscriptionTier),
    __metadata("design:type", String)
], ApplyPromoCodeDto.prototype, "subscriptionTier", void 0);
//# sourceMappingURL=subscription.dto.js.map