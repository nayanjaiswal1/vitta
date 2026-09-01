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
var StripeWebhookController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StripeWebhookController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const stripe_service_1 = require("./stripe.service");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const entities_1 = require("../../database/entities");
const entities_2 = require("../../database/entities");
const mail_service_1 = require("../mail/mail.service");
const notifications_service_1 = require("../notifications/notifications.service");
let StripeWebhookController = StripeWebhookController_1 = class StripeWebhookController {
    constructor(stripeService, subscriptionRepository, invoiceRepository, addonRepository, userRepository, mailService, notificationsService) {
        this.stripeService = stripeService;
        this.subscriptionRepository = subscriptionRepository;
        this.invoiceRepository = invoiceRepository;
        this.addonRepository = addonRepository;
        this.userRepository = userRepository;
        this.mailService = mailService;
        this.notificationsService = notificationsService;
        this.logger = new common_1.Logger(StripeWebhookController_1.name);
    }
    async handleWebhook(signature, request) {
        try {
            const event = this.stripeService.constructWebhookEvent(request.rawBody, signature);
            this.logger.log(`Received Stripe webhook: ${event.type}`);
            switch (event.type) {
                case 'payment_intent.succeeded':
                    await this.handlePaymentIntentSucceeded(event.data.object);
                    break;
                case 'payment_intent.payment_failed':
                    await this.handlePaymentIntentFailed(event.data.object);
                    break;
                case 'customer.subscription.created':
                    await this.handleSubscriptionCreated(event.data.object);
                    break;
                case 'customer.subscription.updated':
                    await this.handleSubscriptionUpdated(event.data.object);
                    break;
                case 'customer.subscription.deleted':
                    await this.handleSubscriptionDeleted(event.data.object);
                    break;
                case 'customer.subscription.trial_will_end':
                    await this.handleTrialWillEnd(event.data.object);
                    break;
                case 'invoice.paid':
                    await this.handleInvoicePaid(event.data.object);
                    break;
                case 'invoice.payment_failed':
                    await this.handleInvoicePaymentFailed(event.data.object);
                    break;
                case 'customer.created':
                    await this.handleCustomerCreated(event.data.object);
                    break;
                case 'customer.updated':
                    await this.handleCustomerUpdated(event.data.object);
                    break;
                case 'payment_method.attached':
                    await this.handlePaymentMethodAttached(event.data.object);
                    break;
                default:
                    this.logger.log(`Unhandled event type: ${event.type}`);
            }
            return { received: true };
        }
        catch (error) {
            this.logger.error(`Webhook error: ${error.message}`, error.stack);
            return { received: false, error: error.message };
        }
    }
    async handlePaymentIntentSucceeded(paymentIntent) {
        this.logger.log(`Payment succeeded: ${paymentIntent.id}`);
        const metadata = paymentIntent.metadata;
        if (metadata.addonId) {
            const addon = await this.addonRepository.findOne({
                where: { id: metadata.addonId },
                relations: ['user'],
            });
            if (addon) {
                addon.status = entities_1.AddonStatus.ACTIVE;
                addon.purchasedAt = new Date();
                await this.addonRepository.save(addon);
                this.logger.log(`Addon purchase confirmed: ${metadata.addonId}`);
                await this.notificationsService.create(addon.userId, {
                    type: entities_2.NotificationKind.PAYMENT_REMINDER,
                    title: 'Addon Purchase Confirmed',
                    message: `Your ${addon.name} addon has been activated successfully.`,
                });
            }
        }
        if (metadata.subscriptionId) {
            const subscription = await this.subscriptionRepository.findOne({
                where: { id: metadata.subscriptionId },
            });
            if (subscription) {
                subscription.status = entities_1.SubscriptionStatus.ACTIVE;
                await this.subscriptionRepository.save(subscription);
                this.logger.log(`Subscription payment confirmed: ${metadata.subscriptionId}`);
            }
        }
        if (paymentIntent.customer) {
            const user = await this.userRepository.findOne({
                where: { stripeCustomerId: paymentIntent.customer },
            });
            if (user) {
                await this.notificationsService.create(user.id, {
                    type: entities_2.NotificationKind.PAYMENT_REMINDER,
                    title: 'Payment Successful',
                    message: `Your payment of ${(paymentIntent.amount / 100).toFixed(2)} ${paymentIntent.currency.toUpperCase()} was processed successfully.`,
                });
            }
        }
    }
    async handlePaymentIntentFailed(paymentIntent) {
        this.logger.warn(`Payment failed: ${paymentIntent.id}`);
        if (paymentIntent.customer) {
            const user = await this.userRepository.findOne({
                where: { stripeCustomerId: paymentIntent.customer },
            });
            if (user) {
                const failureMessage = paymentIntent.last_payment_error?.message || 'Unknown error';
                await this.notificationsService.create(user.id, {
                    type: entities_2.NotificationKind.PAYMENT_REMINDER,
                    title: 'Payment Failed',
                    message: `Your payment of ${(paymentIntent.amount / 100).toFixed(2)} ${paymentIntent.currency.toUpperCase()} failed. Reason: ${failureMessage}`,
                });
                this.logger.log(`Payment failure notification sent to user ${user.id}`);
            }
        }
    }
    async handleSubscriptionCreated(subscription) {
        this.logger.log(`Subscription created: ${subscription.id}`);
        const user = await this.userRepository.findOne({
            where: { stripeCustomerId: subscription.customer },
        });
        if (!user) {
            this.logger.warn(`User not found for customer ${subscription.customer}`);
            return;
        }
        const existingSubscription = await this.subscriptionRepository.findOne({
            where: { stripeSubscriptionId: subscription.id },
        });
        let subscriptionRecord;
        if (existingSubscription) {
            subscriptionRecord = existingSubscription;
        }
        else {
            subscriptionRecord = this.subscriptionRepository.create({
                userId: user.id,
                stripeSubscriptionId: subscription.id,
            });
        }
        subscriptionRecord.status =
            subscription.status === 'trialing' ? entities_1.SubscriptionStatus.TRIALING : entities_1.SubscriptionStatus.ACTIVE;
        subscriptionRecord.stripePriceId = subscription.items.data[0]?.price.id;
        subscriptionRecord.currentPeriodStart = new Date(subscription.current_period_start * 1000);
        subscriptionRecord.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
        if (subscription.trial_start && subscription.trial_end) {
            subscriptionRecord.trialStart = new Date(subscription.trial_start * 1000);
            subscriptionRecord.trialEnd = new Date(subscription.trial_end * 1000);
        }
        subscriptionRecord.cancelAtPeriodEnd = subscription.cancel_at_period_end;
        await this.subscriptionRepository.save(subscriptionRecord);
        await this.notificationsService.create(user.id, {
            type: entities_2.NotificationKind.SUBSCRIPTION_RENEWED,
            title: 'Subscription Activated',
            message: `Your subscription has been ${subscription.status === 'trialing' ? 'started with a trial period' : 'activated successfully'}.`,
        });
        this.logger.log(`Subscription created for user ${user.id}, status: ${subscription.status}`);
    }
    async handleSubscriptionUpdated(subscription) {
        this.logger.log(`Subscription updated: ${subscription.id}`);
        const subscriptionRecord = await this.subscriptionRepository.findOne({
            where: { stripeSubscriptionId: subscription.id },
            relations: ['user'],
        });
        if (!subscriptionRecord) {
            this.logger.warn(`Subscription not found: ${subscription.id}`);
            return;
        }
        const previousStatus = subscriptionRecord.status;
        subscriptionRecord.status = this.mapStripeStatusToInternal(subscription.status);
        subscriptionRecord.stripePriceId = subscription.items.data[0]?.price.id;
        subscriptionRecord.currentPeriodStart = new Date(subscription.current_period_start * 1000);
        subscriptionRecord.currentPeriodEnd = new Date(subscription.current_period_end * 1000);
        subscriptionRecord.cancelAtPeriodEnd = subscription.cancel_at_period_end;
        if (subscription.canceled_at) {
            subscriptionRecord.canceledAt = new Date(subscription.canceled_at * 1000);
        }
        await this.subscriptionRepository.save(subscriptionRecord);
        if (subscription.cancel_at_period_end) {
            await this.notificationsService.create(subscriptionRecord.userId, {
                type: entities_2.NotificationKind.SUBSCRIPTION_RENEWED,
                title: 'Subscription Cancellation Scheduled',
                message: `Your subscription will be canceled on ${new Date(subscription.current_period_end * 1000).toLocaleDateString()}.`,
            });
            this.logger.log(`Subscription ${subscription.id} will cancel at period end`);
        }
        else if (previousStatus !== subscriptionRecord.status) {
            await this.notificationsService.create(subscriptionRecord.userId, {
                type: entities_2.NotificationKind.SUBSCRIPTION_RENEWED,
                title: 'Subscription Updated',
                message: `Your subscription status has been updated to ${subscriptionRecord.status}.`,
            });
        }
        this.logger.log(`Subscription updated for user ${subscriptionRecord.userId}`);
    }
    async handleSubscriptionDeleted(subscription) {
        this.logger.log(`Subscription deleted: ${subscription.id}`);
        const subscriptionRecord = await this.subscriptionRepository.findOne({
            where: { stripeSubscriptionId: subscription.id },
            relations: ['user'],
        });
        if (!subscriptionRecord) {
            this.logger.warn(`Subscription not found: ${subscription.id}`);
            return;
        }
        subscriptionRecord.status = entities_1.SubscriptionStatus.CANCELED;
        subscriptionRecord.canceledAt = new Date();
        subscriptionRecord.tier = entities_1.SubscriptionTier.FREE;
        await this.subscriptionRepository.save(subscriptionRecord);
        await this.notificationsService.create(subscriptionRecord.userId, {
            type: entities_2.NotificationKind.SUBSCRIPTION_RENEWED,
            title: 'Subscription Canceled',
            message: 'Your subscription has been canceled and you have been downgraded to the free tier.',
        });
        this.logger.log(`Subscription canceled for user ${subscriptionRecord.userId}`);
    }
    async handleTrialWillEnd(subscription) {
        this.logger.log(`Trial ending soon for subscription: ${subscription.id}`);
        const user = await this.userRepository.findOne({
            where: { stripeCustomerId: subscription.customer },
        });
        if (!user) {
            this.logger.warn(`User not found for customer ${subscription.customer}`);
            return;
        }
        const trialEndDate = new Date(subscription.trial_end * 1000);
        await this.notificationsService.create(user.id, {
            type: entities_2.NotificationKind.SUBSCRIPTION_RENEWED,
            title: 'Trial Ending Soon',
            message: `Your trial period will end on ${trialEndDate.toLocaleDateString()}. Please add a payment method to continue your subscription.`,
        });
        this.logger.log(`Trial ending notification sent to user ${user.id}`);
    }
    async handleInvoicePaid(invoice) {
        this.logger.log(`Invoice paid: ${invoice.id}`);
        const user = await this.userRepository.findOne({
            where: { stripeCustomerId: invoice.customer },
        });
        if (!user) {
            this.logger.warn(`User not found for customer ${invoice.customer}`);
            return;
        }
        let invoiceRecord = await this.invoiceRepository.findOne({
            where: { stripeInvoiceId: invoice.id },
        });
        if (!invoiceRecord) {
            const count = await this.invoiceRepository.count({ where: { userId: user.id } });
            const invoiceNumber = `INV-${user.id.substring(0, 8)}-${String(count + 1).padStart(4, '0')}`;
            invoiceRecord = this.invoiceRepository.create({
                userId: user.id,
                invoiceNumber,
                stripeInvoiceId: invoice.id,
                subtotal: invoice.subtotal / 100,
                tax: invoice.tax || 0,
                discount: invoice.discount || 0,
                total: invoice.total / 100,
                currency: invoice.currency.toUpperCase(),
                periodStart: new Date(invoice.period_start * 1000),
                periodEnd: new Date(invoice.period_end * 1000),
                receiptUrl: invoice.hosted_invoice_url,
                pdfUrl: invoice.invoice_pdf,
            });
        }
        invoiceRecord.status = entities_1.InvoiceStatus.PAID;
        invoiceRecord.paidAt = new Date();
        await this.invoiceRepository.save(invoiceRecord);
        await this.notificationsService.create(user.id, {
            type: entities_2.NotificationKind.PAYMENT_REMINDER,
            title: 'Invoice Paid',
            message: `Your invoice for $${(invoice.total / 100).toFixed(2)} has been paid successfully.`,
        });
        this.logger.log(`Invoice created/updated for user ${user.id}`);
    }
    async handleInvoicePaymentFailed(invoice) {
        this.logger.warn(`Invoice payment failed: ${invoice.id}`);
        const user = await this.userRepository.findOne({
            where: { stripeCustomerId: invoice.customer },
        });
        if (!user) {
            this.logger.warn(`User not found for customer ${invoice.customer}`);
            return;
        }
        const subscription = await this.subscriptionRepository.findOne({
            where: {
                userId: user.id,
                stripeSubscriptionId: invoice.subscription,
            },
        });
        if (subscription) {
            subscription.status = entities_1.SubscriptionStatus.PAST_DUE;
            await this.subscriptionRepository.save(subscription);
        }
        await this.notificationsService.create(user.id, {
            type: entities_2.NotificationKind.PAYMENT_REMINDER,
            title: 'Payment Failed',
            message: `Your invoice payment of $${(invoice.total / 100).toFixed(2)} has failed. Please update your payment method to avoid service interruption.`,
        });
        this.logger.log(`Invoice payment failure notification sent to user ${user.id}`);
    }
    async handleCustomerCreated(customer) {
        this.logger.log(`Customer created: ${customer.id}`);
        if (customer.email) {
            const user = await this.userRepository.findOne({
                where: { email: customer.email },
            });
            if (user && !user.stripeCustomerId) {
                user.stripeCustomerId = customer.id;
                await this.userRepository.save(user);
                this.logger.log(`Linked Stripe customer ${customer.id} to user ${user.id}`);
            }
        }
    }
    async handleCustomerUpdated(customer) {
        this.logger.log(`Customer updated: ${customer.id}`);
        const user = await this.userRepository.findOne({
            where: { stripeCustomerId: customer.id },
        });
        if (user) {
            let updated = false;
            if (customer.email && customer.email !== user.email) {
                user.email = customer.email;
                updated = true;
            }
            if (updated) {
                await this.userRepository.save(user);
                this.logger.log(`Synced customer data for user ${user.id}`);
            }
        }
    }
    async handlePaymentMethodAttached(paymentMethod) {
        this.logger.log(`Payment method attached: ${paymentMethod.id}`);
        if (paymentMethod.customer) {
            const user = await this.userRepository.findOne({
                where: { stripeCustomerId: paymentMethod.customer },
            });
            if (user) {
                await this.notificationsService.create(user.id, {
                    type: entities_2.NotificationKind.PAYMENT_REMINDER,
                    title: 'Payment Method Added',
                    message: `A new ${paymentMethod.type} payment method ending in ${paymentMethod.card?.last4 || 'xxxx'} has been added to your account.`,
                });
                this.logger.log(`Payment method notification sent to user ${user.id}`);
            }
        }
    }
    mapStripeStatusToInternal(stripeStatus) {
        const statusMap = {
            active: entities_1.SubscriptionStatus.ACTIVE,
            canceled: entities_1.SubscriptionStatus.CANCELED,
            past_due: entities_1.SubscriptionStatus.PAST_DUE,
            trialing: entities_1.SubscriptionStatus.TRIALING,
            incomplete: entities_1.SubscriptionStatus.PAST_DUE,
            incomplete_expired: entities_1.SubscriptionStatus.EXPIRED,
            unpaid: entities_1.SubscriptionStatus.PAST_DUE,
        };
        return statusMap[stripeStatus] || entities_1.SubscriptionStatus.ACTIVE;
    }
};
exports.StripeWebhookController = StripeWebhookController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)(),
    (0, swagger_1.ApiExcludeEndpoint)(),
    __param(0, (0, common_1.Headers)('stripe-signature')),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StripeWebhookController.prototype, "handleWebhook", null);
exports.StripeWebhookController = StripeWebhookController = StripeWebhookController_1 = __decorate([
    (0, swagger_1.ApiTags)('Webhooks'),
    (0, common_1.Controller)('webhooks/stripe'),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Subscription)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Invoice)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.Addon)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [stripe_service_1.StripeService,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        mail_service_1.MailService,
        notifications_service_1.NotificationsService])
], StripeWebhookController);
//# sourceMappingURL=stripe-webhook.controller.js.map