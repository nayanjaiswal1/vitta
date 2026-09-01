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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var StripeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StripeService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const stripe_1 = __importDefault(require("stripe"));
let StripeService = StripeService_1 = class StripeService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(StripeService_1.name);
        const apiKey = this.configService.get('STRIPE_SECRET_KEY');
        if (!apiKey) {
            this.logger.warn('Stripe API key not configured. Payment processing will not work.');
            return;
        }
        this.stripe = new stripe_1.default(apiKey, {
            apiVersion: '2025-12-15.clover',
            typescript: true,
        });
        this.logger.log('Stripe service initialized successfully');
    }
    async createCustomer(params) {
        return this.stripe.customers.create({
            email: params.email,
            name: params.name,
            metadata: params.metadata || {},
        });
    }
    async updateCustomer(customerId, params) {
        return this.stripe.customers.update(customerId, params);
    }
    async createPaymentIntent(params) {
        const paymentIntentParams = {
            amount: Math.round(params.amount),
            currency: params.currency.toLowerCase(),
            metadata: params.metadata || {},
            description: params.description,
        };
        if (params.customer) {
            paymentIntentParams.customer = params.customer;
        }
        if (params.paymentMethod) {
            paymentIntentParams.payment_method = params.paymentMethod;
            if (params.confirm) {
                paymentIntentParams.confirm = true;
                paymentIntentParams.return_url = this.configService.get('STRIPE_RETURN_URL', 'http://localhost:3001/payment/complete');
            }
        }
        return this.stripe.paymentIntents.create(paymentIntentParams);
    }
    async confirmPaymentIntent(paymentIntentId, params) {
        return this.stripe.paymentIntents.confirm(paymentIntentId, params);
    }
    async createSubscription(params) {
        const subscriptionParams = {
            customer: params.customer,
            items: [{ price: params.priceId }],
            metadata: params.metadata || {},
            payment_behavior: 'default_incomplete',
            payment_settings: { save_default_payment_method: 'on_subscription' },
            expand: ['latest_invoice.payment_intent'],
        };
        if (params.trialPeriodDays) {
            subscriptionParams.trial_period_days = params.trialPeriodDays;
        }
        if (params.prorationBehavior) {
            subscriptionParams.proration_behavior = params.prorationBehavior;
        }
        return this.stripe.subscriptions.create(subscriptionParams);
    }
    async updateSubscription(subscriptionId, params) {
        const updateParams = {
            metadata: params.metadata,
            proration_behavior: params.prorationBehavior || 'create_prorations',
        };
        if (params.priceId) {
            const subscription = await this.stripe.subscriptions.retrieve(subscriptionId);
            updateParams.items = [
                {
                    id: subscription.items.data[0].id,
                    price: params.priceId,
                },
            ];
        }
        return this.stripe.subscriptions.update(subscriptionId, updateParams);
    }
    async cancelSubscription(subscriptionId, cancelAtPeriodEnd = true) {
        if (cancelAtPeriodEnd) {
            return this.stripe.subscriptions.update(subscriptionId, {
                cancel_at_period_end: true,
            });
        }
        else {
            return this.stripe.subscriptions.cancel(subscriptionId);
        }
    }
    async reactivateSubscription(subscriptionId) {
        return this.stripe.subscriptions.update(subscriptionId, {
            cancel_at_period_end: false,
        });
    }
    async createProduct(params) {
        return this.stripe.products.create({
            name: params.name,
            description: params.description,
            metadata: params.metadata || {},
        });
    }
    async createPrice(params) {
        const priceParams = {
            product: params.product,
            unit_amount: Math.round(params.unitAmount),
            currency: params.currency.toLowerCase(),
            metadata: params.metadata || {},
        };
        if (params.recurring) {
            priceParams.recurring = {
                interval: params.recurring.interval,
                interval_count: params.recurring.intervalCount || 1,
            };
        }
        return this.stripe.prices.create(priceParams);
    }
    async attachPaymentMethod(paymentMethodId, customerId) {
        return this.stripe.paymentMethods.attach(paymentMethodId, {
            customer: customerId,
        });
    }
    async setDefaultPaymentMethod(customerId, paymentMethodId) {
        return this.stripe.customers.update(customerId, {
            invoice_settings: {
                default_payment_method: paymentMethodId,
            },
        });
    }
    async listPaymentMethods(customerId) {
        const paymentMethods = await this.stripe.paymentMethods.list({
            customer: customerId,
            type: 'card',
        });
        return paymentMethods.data;
    }
    async detachPaymentMethod(paymentMethodId) {
        return this.stripe.paymentMethods.detach(paymentMethodId);
    }
    async retrieveInvoice(invoiceId) {
        return this.stripe.invoices.retrieve(invoiceId);
    }
    async listInvoices(customerId, limit = 100) {
        const invoices = await this.stripe.invoices.list({
            customer: customerId,
            limit,
        });
        return invoices.data;
    }
    async createCheckoutSession(params) {
        return this.stripe.checkout.sessions.create({
            customer: params.customer,
            mode: params.mode || 'subscription',
            line_items: [
                {
                    price: params.priceId,
                    quantity: 1,
                },
            ],
            success_url: params.successUrl,
            cancel_url: params.cancelUrl,
            metadata: params.metadata || {},
        });
    }
    constructWebhookEvent(body, signature) {
        const webhookSecret = this.configService.get('STRIPE_WEBHOOK_SECRET');
        if (!webhookSecret) {
            throw new Error('Stripe webhook secret not configured');
        }
        return this.stripe.webhooks.constructEvent(body, signature, webhookSecret);
    }
    async createPortalSession(params) {
        return this.stripe.billingPortal.sessions.create({
            customer: params.customer,
            return_url: params.returnUrl,
        });
    }
};
exports.StripeService = StripeService;
exports.StripeService = StripeService = StripeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], StripeService);
//# sourceMappingURL=stripe.service.js.map