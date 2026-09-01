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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionsController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const subscriptions_service_1 = require("./subscriptions.service");
const addons_service_1 = require("./addons.service");
const promo_code_service_1 = require("./promo-code.service");
const subscription_dto_1 = require("./dto/subscription.dto");
const stripe_service_1 = require("../payments/stripe.service");
let SubscriptionsController = class SubscriptionsController {
    constructor(subscriptionsService, addonsService, promoCodeService, stripeService) {
        this.subscriptionsService = subscriptionsService;
        this.addonsService = addonsService;
        this.promoCodeService = promoCodeService;
        this.stripeService = stripeService;
    }
    async getCurrentSubscription(req) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.getCurrentSubscription(userId);
    }
    async getUsage(req) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.getUsage(userId);
    }
    async upgradeSubscription(req, upgradeDto) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.upgradeSubscription(userId, upgradeDto);
    }
    async cancelSubscription(req, cancelDto) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.cancelSubscription(userId, cancelDto);
    }
    async reactivateSubscription(req, reactivateDto) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.reactivateSubscription(userId, reactivateDto);
    }
    async getBillingHistory(req) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.getBillingHistory(userId);
    }
    async getInvoice(req, invoiceId) {
        const userId = req.user?.id || req.user?.userId;
        return this.subscriptionsService.getInvoice(userId, invoiceId);
    }
    async updatePaymentMethod(req, paymentDto) {
        const userId = req.user?.id || req.user?.userId;
        try {
            const subscription = await this.subscriptionsService.getCurrentSubscription(userId);
            if (!subscription) {
                throw new common_1.BadRequestException('No subscription found');
            }
            const user = req.user;
            const stripeCustomerId = user.stripeCustomerId;
            if (!stripeCustomerId) {
                throw new common_1.BadRequestException('No Stripe customer ID found. Please upgrade your subscription first.');
            }
            await this.stripeService.attachPaymentMethod(paymentDto.paymentMethodId, stripeCustomerId);
            await this.stripeService.setDefaultPaymentMethod(stripeCustomerId, paymentDto.paymentMethodId);
            return {
                success: true,
                message: 'Payment method updated successfully',
            };
        }
        catch (error) {
            throw new common_1.BadRequestException(`Failed to update payment method: ${error.message || 'Unknown error'}`);
        }
    }
    async applyPromoCode(req, promoDto) {
        const userId = req.user?.id || req.user?.userId;
        const validation = await this.promoCodeService.validatePromoCode({
            code: promoDto.code,
            userId,
            amount: promoDto.amount || 0,
            subscriptionTier: promoDto.subscriptionTier,
        });
        if (!validation.isValid) {
            return {
                success: false,
                error: validation.error,
            };
        }
        await this.promoCodeService.applyPromoCode({
            code: promoDto.code,
            userId,
            amount: promoDto.amount || 0,
            subscriptionTier: promoDto.subscriptionTier,
        });
        return {
            success: true,
            message: 'Promo code applied successfully',
            discount: validation.discountAmount,
            finalAmount: validation.finalAmount,
            promoCode: {
                code: validation.promoCode.code,
                type: validation.promoCode.kind,
                freeTrialDays: validation.promoCode.freeTrialDays,
            },
        };
    }
    async getPlans() {
        return {
            plans: [
                {
                    tier: 'free',
                    name: 'Free',
                    price: 0,
                    billingCycle: null,
                    features: ['100 transactions per month', '3 accounts', '2 budgets', 'Basic reports'],
                },
                {
                    tier: 'basic',
                    name: 'Basic',
                    monthlyPrice: 9.99,
                    yearlyPrice: 99.99,
                    features: [
                        '1,000 transactions per month',
                        '10 accounts',
                        '10 budgets',
                        'Groups & sharing',
                        'Advanced reports',
                        'CSV import/export',
                    ],
                },
                {
                    tier: 'premium',
                    name: 'Premium',
                    monthlyPrice: 29.99,
                    yearlyPrice: 299.99,
                    features: [
                        '10,000 transactions per month',
                        '50 accounts',
                        'Unlimited budgets',
                        'Investments tracking',
                        'Advanced analytics',
                        'AI-powered insights',
                        'Email integration',
                        'Priority support',
                    ],
                },
                {
                    tier: 'enterprise',
                    name: 'Enterprise',
                    monthlyPrice: 99.99,
                    yearlyPrice: 999.99,
                    features: [
                        'Unlimited everything',
                        'AI assistant',
                        'Predictive analytics',
                        'API access',
                        'SSO integration',
                        'Dedicated account manager',
                        'Custom onboarding',
                        'Team permissions',
                    ],
                },
            ],
        };
    }
    async getAvailableAddons() {
        return this.addonsService.getAvailableAddons();
    }
    async getUserAddons(req) {
        const userId = req.user?.id || req.user?.userId;
        return this.addonsService.getUserAddons(userId);
    }
    async purchaseAddon(req, purchaseDto) {
        const userId = req.user?.id || req.user?.userId;
        return this.addonsService.purchaseAddon(userId, purchaseDto);
    }
    async cancelAddon(req, addonId) {
        const userId = req.user?.id || req.user?.userId;
        return this.addonsService.cancelAddon(userId, addonId);
    }
};
exports.SubscriptionsController = SubscriptionsController;
__decorate([
    (0, common_1.Get)('current'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getCurrentSubscription", null);
__decorate([
    (0, common_1.Get)('usage'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getUsage", null);
__decorate([
    (0, common_1.Post)('upgrade'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, subscription_dto_1.UpgradeSubscriptionDto]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "upgradeSubscription", null);
__decorate([
    (0, common_1.Post)('cancel'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, subscription_dto_1.CancelSubscriptionDto]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "cancelSubscription", null);
__decorate([
    (0, common_1.Post)('reactivate'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, subscription_dto_1.ReactivateSubscriptionDto]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "reactivateSubscription", null);
__decorate([
    (0, common_1.Get)('billing-history'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getBillingHistory", null);
__decorate([
    (0, common_1.Get)('invoices/:id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getInvoice", null);
__decorate([
    (0, common_1.Put)('payment-method'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, subscription_dto_1.UpdatePaymentMethodDto]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "updatePaymentMethod", null);
__decorate([
    (0, common_1.Post)('promo-code'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, subscription_dto_1.ApplyPromoCodeDto]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "applyPromoCode", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('plans'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getPlans", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('addons'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getAvailableAddons", null);
__decorate([
    (0, common_1.Get)('my-addons'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "getUserAddons", null);
__decorate([
    (0, common_1.Post)('addons/purchase'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "purchaseAddon", null);
__decorate([
    (0, common_1.Delete)('addons/:id'),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], SubscriptionsController.prototype, "cancelAddon", null);
exports.SubscriptionsController = SubscriptionsController = __decorate([
    (0, swagger_1.ApiTags)('Subscriptions'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.Controller)('subscriptions'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    __metadata("design:paramtypes", [subscriptions_service_1.SubscriptionsService,
        addons_service_1.AddonsService,
        promo_code_service_1.PromoCodeService,
        stripe_service_1.StripeService])
], SubscriptionsController);
//# sourceMappingURL=subscriptions.controller.js.map