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
var SubscriptionsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionsService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const feature_access_service_1 = require("../../common/services/feature-access.service");
const subscription_config_1 = require("../../common/config/subscription-config");
const stripe_service_1 = require("../payments/stripe.service");
let SubscriptionsService = SubscriptionsService_1 = class SubscriptionsService {
    constructor(subscriptionRepository, usageTrackingRepository, invoiceRepository, userRepository, stripeService, featureAccessService) {
        this.subscriptionRepository = subscriptionRepository;
        this.usageTrackingRepository = usageTrackingRepository;
        this.invoiceRepository = invoiceRepository;
        this.userRepository = userRepository;
        this.stripeService = stripeService;
        this.featureAccessService = featureAccessService;
        this.logger = new common_1.Logger(SubscriptionsService_1.name);
        this.STRIPE_PRICE_IDS = {
            [entities_1.SubscriptionTier.BASIC]: {
                monthly: process.env.STRIPE_BASIC_MONTHLY_PRICE_ID || 'price_basic_monthly',
                yearly: process.env.STRIPE_BASIC_YEARLY_PRICE_ID || 'price_basic_yearly',
            },
            [entities_1.SubscriptionTier.PREMIUM]: {
                monthly: process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID || 'price_premium_monthly',
                yearly: process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID || 'price_premium_yearly',
            },
            [entities_1.SubscriptionTier.ENTERPRISE]: {
                monthly: process.env.STRIPE_ENTERPRISE_MONTHLY_PRICE_ID || 'price_enterprise_monthly',
                yearly: process.env.STRIPE_ENTERPRISE_YEARLY_PRICE_ID || 'price_enterprise_yearly',
            },
        };
    }
    async getCurrentSubscription(userId) {
        let subscription = await this.subscriptionRepository.findOne({
            where: { userId },
        });
        if (!subscription) {
            subscription = await this.createDefaultSubscription(userId);
        }
        const limits = (0, subscription_config_1.getTierLimits)(subscription.tier);
        const isActive = subscription.status === entities_1.SubscriptionStatus.ACTIVE ||
            subscription.status === entities_1.SubscriptionStatus.TRIALING;
        return {
            id: subscription.id,
            tier: subscription.tier,
            status: subscription.status,
            billingCycle: subscription.billingCycle,
            price: subscription.price,
            currentPeriodStart: subscription.currentPeriodStart,
            currentPeriodEnd: subscription.currentPeriodEnd,
            cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
            isActive,
            limits,
            createdAt: subscription.createdAt,
            updatedAt: subscription.updatedAt,
        };
    }
    async getUsage(userId) {
        const currentPeriod = this.getCurrentPeriod();
        let usage = await this.usageTrackingRepository.findOne({
            where: { userId, ...currentPeriod },
        });
        if (!usage) {
            usage = this.usageTrackingRepository.create({
                userId,
                ...currentPeriod,
                storageUsedBytes: 0,
            });
            await this.usageTrackingRepository.save(usage);
        }
        return {
            transactionsCount: usage.transactionsCount,
            accountsCount: usage.accountsCount,
            budgetsCount: usage.budgetsCount,
            groupsCount: usage.groupsCount,
            investmentsCount: usage.investmentsCount,
            reportsCount: usage.reportsCount,
            apiCallsCount: usage.apiCallsCount,
            exportsCount: usage.exportsCount,
            importsCount: usage.importsCount,
            storageUsedBytes: Number(usage.storageUsedBytes),
            aiAssistantCalls: usage.aiAssistantCalls,
            advancedAnalyticsViews: usage.advancedAnalyticsViews,
            insightsGenerated: usage.insightsGenerated,
            periodYear: usage.periodYear,
            periodMonth: usage.periodMonth,
        };
    }
    async upgradeSubscription(userId, dto) {
        const subscription = await this.subscriptionRepository.findOne({ where: { userId } });
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!subscription) {
            throw new common_1.NotFoundException('Subscription not found');
        }
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (dto.tier === entities_1.SubscriptionTier.FREE) {
            throw new common_1.BadRequestException('Cannot downgrade to FREE tier. Use cancel subscription instead.');
        }
        try {
            let stripeCustomerId = subscription.stripeCustomerId;
            if (!stripeCustomerId) {
                this.logger.log(`Creating Stripe customer for user ${userId}`);
                const customer = await this.stripeService.createCustomer({
                    email: user.email,
                    name: `${user.firstName} ${user.lastName}`,
                    metadata: { userId: user.id },
                });
                stripeCustomerId = customer.id;
                subscription.metadata = { ...(subscription.metadata || {}), stripeCustomerId };
                await this.subscriptionRepository.save(subscription);
            }
            const priceId = dto.billingCycle === entities_1.BillingCycle.MONTHLY
                ? this.STRIPE_PRICE_IDS[dto.tier].monthly
                : this.STRIPE_PRICE_IDS[dto.tier].yearly;
            const pricing = {
                [entities_1.SubscriptionTier.BASIC]: { monthly: 9.99, yearly: 99.99 },
                [entities_1.SubscriptionTier.PREMIUM]: { monthly: 29.99, yearly: 299.99 },
                [entities_1.SubscriptionTier.ENTERPRISE]: { monthly: 99.99, yearly: 999.99 },
            };
            subscription.price =
                dto.billingCycle === entities_1.BillingCycle.MONTHLY
                    ? pricing[dto.tier].monthly
                    : pricing[dto.tier].yearly;
            if (subscription.stripeSubscriptionId && stripeCustomerId) {
                this.logger.log(`Updating Stripe subscription ${subscription.stripeSubscriptionId} for user ${userId}`);
                const stripeSubscription = await this.stripeService.updateSubscription(subscription.stripeSubscriptionId, {
                    priceId,
                    metadata: {
                        userId,
                        tier: dto.tier,
                        billingCycle: dto.billingCycle,
                    },
                    prorationBehavior: 'create_prorations',
                });
                subscription.stripePriceId = priceId;
                subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
                subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
            }
            else {
                this.logger.log(`Creating new Stripe subscription for user ${userId}`);
                const stripeSubscription = (await this.stripeService.createSubscription({
                    customer: stripeCustomerId,
                    priceId,
                    metadata: {
                        userId,
                        subscriptionId: subscription.id,
                        tier: dto.tier,
                        billingCycle: dto.billingCycle,
                    },
                }));
                subscription.stripeSubscriptionId = stripeSubscription.id;
                subscription.stripePriceId = priceId;
                subscription.currentPeriodStart = new Date(stripeSubscription.current_period_start * 1000);
                subscription.currentPeriodEnd = new Date(stripeSubscription.current_period_end * 1000);
                if (stripeSubscription.status === 'trialing') {
                    subscription.status = entities_1.SubscriptionStatus.TRIALING;
                    subscription.trialStart = new Date(stripeSubscription.trial_start * 1000);
                    subscription.trialEnd = new Date(stripeSubscription.trial_end * 1000);
                }
            }
            subscription.tier = dto.tier;
            subscription.status = entities_1.SubscriptionStatus.ACTIVE;
            subscription.billingCycle = dto.billingCycle;
            subscription.cancelAtPeriodEnd = false;
            subscription.canceledAt = null;
            await this.subscriptionRepository.save(subscription);
            this.logger.log(`Successfully upgraded subscription for user ${userId} to ${dto.tier}`);
            return this.getCurrentSubscription(userId);
        }
        catch (error) {
            this.logger.error(`Failed to upgrade subscription for user ${userId}`, error.stack);
            throw new common_1.BadRequestException(`Failed to upgrade subscription: ${error.message || 'Unknown error'}`);
        }
    }
    async cancelSubscription(userId, dto) {
        const subscription = await this.subscriptionRepository.findOne({ where: { userId } });
        if (!subscription) {
            throw new common_1.NotFoundException('Subscription not found');
        }
        if (subscription.tier === entities_1.SubscriptionTier.FREE) {
            throw new common_1.BadRequestException('Cannot cancel FREE subscription');
        }
        if (dto.cancelAtPeriodEnd) {
            subscription.cancelAtPeriodEnd = true;
            subscription.canceledAt = new Date();
        }
        else {
            subscription.status = entities_1.SubscriptionStatus.CANCELED;
            subscription.canceledAt = new Date();
            subscription.tier = entities_1.SubscriptionTier.FREE;
        }
        await this.subscriptionRepository.save(subscription);
        return this.getCurrentSubscription(userId);
    }
    async reactivateSubscription(userId, dto) {
        const subscription = await this.subscriptionRepository.findOne({ where: { userId } });
        if (!subscription) {
            throw new common_1.NotFoundException('Subscription not found');
        }
        if (subscription.status !== entities_1.SubscriptionStatus.CANCELED && !subscription.cancelAtPeriodEnd) {
            throw new common_1.BadRequestException('Subscription is not canceled');
        }
        subscription.status = entities_1.SubscriptionStatus.ACTIVE;
        subscription.cancelAtPeriodEnd = false;
        subscription.canceledAt = null;
        if (dto.billingCycle) {
            subscription.billingCycle = dto.billingCycle;
        }
        await this.subscriptionRepository.save(subscription);
        return this.getCurrentSubscription(userId);
    }
    async getBillingHistory(userId) {
        return this.invoiceRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }
    async checkFeatureAccess(userId, feature) {
        const subscription = await this.getCurrentSubscription(userId);
        return this.featureAccessService.canAccessFeature(subscription.tier, feature);
    }
    mapResourceToUsageField(resource) {
        const mapping = {
            maxTransactionsPerMonth: 'transactionsCount',
            maxTransactionsTotal: 'transactionsCount',
            maxAccounts: 'accountsCount',
            maxBudgets: 'budgetsCount',
            maxCategories: 'categoriesCount',
            maxReportsPerMonth: 'reportsCount',
            maxApiCallsPerMonth: 'apiCallsCount',
            maxExportsPerMonth: 'exportsCount',
            maxStorageGB: 'storageUsed',
            maxInvestmentAccounts: 'investmentsCount',
            maxPortfolios: 'investmentsCount',
            maxWebhooks: 'webhooksCount',
            maxUsers: 'usersCount',
        };
        return mapping[resource] || resource.toString();
    }
    async checkUsageLimit(userId, resource) {
        const subscription = await this.getCurrentSubscription(userId);
        const usage = await this.getUsage(userId);
        const usageField = this.mapResourceToUsageField(resource);
        const currentUsage = usage[usageField] || 0;
        return this.featureAccessService.hasExceededLimit(subscription.tier, resource, currentUsage, []);
    }
    async incrementUsage(userId, resource, amount = 1) {
        const currentPeriod = this.getCurrentPeriod();
        let usage = await this.usageTrackingRepository.findOne({
            where: { userId, ...currentPeriod },
        });
        if (!usage) {
            usage = this.usageTrackingRepository.create({
                userId,
                ...currentPeriod,
                storageUsedBytes: 0,
            });
        }
        const resourceKey = `${resource}Count`;
        if (typeof usage[resourceKey] === 'number') {
            usage[resourceKey] = usage[resourceKey] + amount;
        }
        await this.usageTrackingRepository.save(usage);
    }
    async decrementUsage(userId, resource, amount = 1) {
        const currentPeriod = this.getCurrentPeriod();
        const usage = await this.usageTrackingRepository.findOne({
            where: { userId, ...currentPeriod },
        });
        if (usage) {
            const resourceKey = `${resource}Count`;
            if (typeof usage[resourceKey] === 'number') {
                usage[resourceKey] = Math.max(0, usage[resourceKey] - amount);
                await this.usageTrackingRepository.save(usage);
            }
        }
    }
    async getInvoice(userId, invoiceId) {
        const invoice = await this.invoiceRepository.findOne({
            where: { id: invoiceId },
            relations: ['user', 'subscription'],
        });
        if (!invoice) {
            throw new common_1.NotFoundException('Invoice not found');
        }
        if (invoice.userId !== userId) {
            throw new common_1.ForbiddenException('You do not have access to this invoice');
        }
        return invoice;
    }
    async getUserInvoices(userId, limit = 50) {
        return this.invoiceRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }
    async createDefaultSubscription(userId) {
        const subscription = this.subscriptionRepository.create({
            userId,
            tier: entities_1.SubscriptionTier.FREE,
            status: entities_1.SubscriptionStatus.ACTIVE,
        });
        return this.subscriptionRepository.save(subscription);
    }
    getCurrentPeriod() {
        const now = new Date();
        return { periodYear: now.getFullYear(), periodMonth: now.getMonth() + 1 };
    }
};
exports.SubscriptionsService = SubscriptionsService;
exports.SubscriptionsService = SubscriptionsService = SubscriptionsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Subscription)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.UsageTracking)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Invoice)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        stripe_service_1.StripeService,
        feature_access_service_1.FeatureAccessService])
], SubscriptionsService);
//# sourceMappingURL=subscriptions.service.js.map