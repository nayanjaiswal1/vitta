import { Controller, Post, Headers, RawBodyRequest, Req, Logger } from '@nestjs/common';
import { ApiTags, ApiExcludeEndpoint } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Request } from 'express';
import { StripeService } from './stripe.service';
import { Public } from '@common/decorators/public.decorator';
import { Subscription, SubscriptionStatus, SubscriptionTier } from '@database/entities/subscription.entity';
import { Invoice, InvoiceStatus } from '@database/entities/invoice.entity';
import { Addon, AddonStatus } from '@database/entities/addon.entity';
import { User } from '@database/entities/user.entity';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';

@ApiTags('Webhooks')
@Controller('webhooks/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private stripeService: StripeService,
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(Addon)
    private addonRepository: Repository<Addon>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
  ) {}

  /**
   * Stripe webhook endpoint
   * This endpoint receives events from Stripe about payments, subscriptions, etc.
   */
  @Public()
  @Post()
  @ApiExcludeEndpoint() // Don't show in Swagger docs
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ) {
    try {
      const event = this.stripeService.constructWebhookEvent(
        request.rawBody,
        signature,
      );

      this.logger.log(`Received Stripe webhook: ${event.type}`);

      // Handle different event types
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
    } catch (error) {
      this.logger.error(`Webhook error: ${error.message}`, error.stack);
      return { received: false, error: error.message };
    }
  }

  /**
   * Handle successful payment
   */
  private async handlePaymentIntentSucceeded(paymentIntent: any) {
    this.logger.log(`Payment succeeded: ${paymentIntent.id}`);

    const metadata = paymentIntent.metadata;

    // Handle addon purchase
    if (metadata.addonId) {
      const addon = await this.addonRepository.findOne({
        where: { id: metadata.addonId },
        relations: ['user'],
      });

      if (addon) {
        addon.status = AddonStatus.ACTIVE;
        addon.purchasedAt = new Date();
        await this.addonRepository.save(addon);

        this.logger.log(`Addon purchase confirmed: ${metadata.addonId}`);

        // Send notification
        await this.notificationsService.create({
          userId: addon.userId,
          type: 'payment',
          title: 'Addon Purchase Confirmed',
          message: `Your ${addon.name} addon has been activated successfully.`,
          priority: 'medium',
        });
      }
    }

    // Handle subscription payment
    if (metadata.subscriptionId) {
      const subscription = await this.subscriptionRepository.findOne({
        where: { id: metadata.subscriptionId },
      });

      if (subscription) {
        subscription.status = SubscriptionStatus.ACTIVE;
        await this.subscriptionRepository.save(subscription);

        this.logger.log(`Subscription payment confirmed: ${metadata.subscriptionId}`);
      }
    }

    // Find user by Stripe customer ID
    if (paymentIntent.customer) {
      const user = await this.userRepository.findOne({
        where: { stripeCustomerId: paymentIntent.customer },
      });

      if (user) {
        // Send payment confirmation notification
        await this.notificationsService.create({
          userId: user.id,
          type: 'payment',
          title: 'Payment Successful',
          message: `Your payment of ${(paymentIntent.amount / 100).toFixed(2)} ${paymentIntent.currency.toUpperCase()} was processed successfully.`,
          priority: 'medium',
        });
      }
    }
  }

  /**
   * Handle failed payment
   */
  private async handlePaymentIntentFailed(paymentIntent: any) {
    this.logger.warn(`Payment failed: ${paymentIntent.id}`);

    // Find user by Stripe customer ID
    if (paymentIntent.customer) {
      const user = await this.userRepository.findOne({
        where: { stripeCustomerId: paymentIntent.customer },
      });

      if (user) {
        const failureMessage = paymentIntent.last_payment_error?.message || 'Unknown error';

        // Send payment failure notification
        await this.notificationsService.create({
          userId: user.id,
          type: 'payment',
          title: 'Payment Failed',
          message: `Your payment of ${(paymentIntent.amount / 100).toFixed(2)} ${paymentIntent.currency.toUpperCase()} failed. Reason: ${failureMessage}`,
          priority: 'high',
        });

        this.logger.log(`Payment failure notification sent to user ${user.id}`);
      }
    }
  }

  /**
   * Handle new subscription creation
   */
  private async handleSubscriptionCreated(subscription: any) {
    this.logger.log(`Subscription created: ${subscription.id}`);

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripeCustomerId: subscription.customer },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${subscription.customer}`);
      return;
    }

    // Create or update subscription record
    const existingSubscription = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscription.id },
    });

    let subscriptionRecord: Subscription;

    if (existingSubscription) {
      subscriptionRecord = existingSubscription;
    } else {
      subscriptionRecord = this.subscriptionRepository.create({
        userId: user.id,
        stripeCustomerId: subscription.customer,
        stripeSubscriptionId: subscription.id,
      });
    }

    // Update subscription details
    subscriptionRecord.status = subscription.status === 'trialing' ? SubscriptionStatus.TRIALING : SubscriptionStatus.ACTIVE;
    subscriptionRecord.stripePriceId = subscription.items.data[0]?.price.id;
    subscriptionRecord.currentPeriodStart = new Date(subscription.current_period_start * 1000);
    subscriptionRecord.currentPeriodEnd = new Date(subscription.current_period_end * 1000);

    if (subscription.trial_start && subscription.trial_end) {
      subscriptionRecord.trialStart = new Date(subscription.trial_start * 1000);
      subscriptionRecord.trialEnd = new Date(subscription.trial_end * 1000);
    }

    subscriptionRecord.cancelAtPeriodEnd = subscription.cancel_at_period_end;

    await this.subscriptionRepository.save(subscriptionRecord);

    // Send notification
    await this.notificationsService.create({
      userId: user.id,
      type: 'subscription',
      title: 'Subscription Activated',
      message: `Your subscription has been ${subscription.status === 'trialing' ? 'started with a trial period' : 'activated successfully'}.`,
      priority: 'high',
    });

    this.logger.log(`Subscription created for user ${user.id}, status: ${subscription.status}`);
  }

  /**
   * Handle subscription updates (upgrades, downgrades, renewals)
   */
  private async handleSubscriptionUpdated(subscription: any) {
    this.logger.log(`Subscription updated: ${subscription.id}`);

    // Find subscription by Stripe ID
    const subscriptionRecord = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscription.id },
      relations: ['user'],
    });

    if (!subscriptionRecord) {
      this.logger.warn(`Subscription not found: ${subscription.id}`);
      return;
    }

    // Update subscription details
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

    // Send notification for important changes
    if (subscription.cancel_at_period_end) {
      await this.notificationsService.create({
        userId: subscriptionRecord.userId,
        type: 'subscription',
        title: 'Subscription Cancellation Scheduled',
        message: `Your subscription will be canceled on ${new Date(subscription.current_period_end * 1000).toLocaleDateString()}.`,
        priority: 'high',
      });

      this.logger.log(`Subscription ${subscription.id} will cancel at period end`);
    } else if (previousStatus !== subscriptionRecord.status) {
      await this.notificationsService.create({
        userId: subscriptionRecord.userId,
        type: 'subscription',
        title: 'Subscription Updated',
        message: `Your subscription status has been updated to ${subscriptionRecord.status}.`,
        priority: 'medium',
      });
    }

    this.logger.log(`Subscription updated for user ${subscriptionRecord.userId}`);
  }

  /**
   * Handle subscription cancellation
   */
  private async handleSubscriptionDeleted(subscription: any) {
    this.logger.log(`Subscription deleted: ${subscription.id}`);

    // Find subscription by Stripe ID
    const subscriptionRecord = await this.subscriptionRepository.findOne({
      where: { stripeSubscriptionId: subscription.id },
      relations: ['user'],
    });

    if (!subscriptionRecord) {
      this.logger.warn(`Subscription not found: ${subscription.id}`);
      return;
    }

    // Update subscription status to canceled
    subscriptionRecord.status = SubscriptionStatus.CANCELED;
    subscriptionRecord.canceledAt = new Date();

    // Downgrade to free tier
    subscriptionRecord.tier = SubscriptionTier.FREE;

    await this.subscriptionRepository.save(subscriptionRecord);

    // Send cancellation notification
    await this.notificationsService.create({
      userId: subscriptionRecord.userId,
      type: 'subscription',
      title: 'Subscription Canceled',
      message: 'Your subscription has been canceled and you have been downgraded to the free tier.',
      priority: 'high',
    });

    this.logger.log(`Subscription canceled for user ${subscriptionRecord.userId}`);
  }

  /**
   * Handle trial ending soon (3 days before)
   */
  private async handleTrialWillEnd(subscription: any) {
    this.logger.log(`Trial ending soon for subscription: ${subscription.id}`);

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripeCustomerId: subscription.customer },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${subscription.customer}`);
      return;
    }

    const trialEndDate = new Date(subscription.trial_end * 1000);

    // Send trial ending notification
    await this.notificationsService.create({
      userId: user.id,
      type: 'subscription',
      title: 'Trial Ending Soon',
      message: `Your trial period will end on ${trialEndDate.toLocaleDateString()}. Please add a payment method to continue your subscription.`,
      priority: 'high',
    });

    this.logger.log(`Trial ending notification sent to user ${user.id}`);
  }

  /**
   * Handle successful invoice payment
   */
  private async handleInvoicePaid(invoice: any) {
    this.logger.log(`Invoice paid: ${invoice.id}`);

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripeCustomerId: invoice.customer },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${invoice.customer}`);
      return;
    }

    // Create or update invoice record
    let invoiceRecord = await this.invoiceRepository.findOne({
      where: { stripeInvoiceId: invoice.id },
    });

    if (!invoiceRecord) {
      // Generate invoice number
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

    invoiceRecord.status = InvoiceStatus.PAID;
    invoiceRecord.paidAt = new Date();

    await this.invoiceRepository.save(invoiceRecord);

    // Send receipt notification
    await this.notificationsService.create({
      userId: user.id,
      type: 'payment',
      title: 'Invoice Paid',
      message: `Your invoice for $${(invoice.total / 100).toFixed(2)} has been paid successfully.`,
      priority: 'medium',
    });

    this.logger.log(`Invoice created/updated for user ${user.id}`);
  }

  /**
   * Handle failed invoice payment
   */
  private async handleInvoicePaymentFailed(invoice: any) {
    this.logger.warn(`Invoice payment failed: ${invoice.id}`);

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripeCustomerId: invoice.customer },
    });

    if (!user) {
      this.logger.warn(`User not found for customer ${invoice.customer}`);
      return;
    }

    // Update subscription to past_due if exists
    const subscription = await this.subscriptionRepository.findOne({
      where: {
        userId: user.id,
        stripeSubscriptionId: invoice.subscription,
      },
    });

    if (subscription) {
      subscription.status = SubscriptionStatus.PAST_DUE;
      await this.subscriptionRepository.save(subscription);
    }

    // Send payment failure notification
    await this.notificationsService.create({
      userId: user.id,
      type: 'payment',
      title: 'Payment Failed',
      message: `Your invoice payment of $${(invoice.total / 100).toFixed(2)} has failed. Please update your payment method to avoid service interruption.`,
      priority: 'high',
    });

    this.logger.log(`Invoice payment failure notification sent to user ${user.id}`);
  }

  /**
   * Handle new customer creation
   */
  private async handleCustomerCreated(customer: any) {
    this.logger.log(`Customer created: ${customer.id}`);

    // Find user by email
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

  /**
   * Handle customer updates
   */
  private async handleCustomerUpdated(customer: any) {
    this.logger.log(`Customer updated: ${customer.id}`);

    // Find user by Stripe customer ID
    const user = await this.userRepository.findOne({
      where: { stripeCustomerId: customer.id },
    });

    if (user) {
      // Sync customer data if needed (email updates, etc.)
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

  /**
   * Handle payment method attached
   */
  private async handlePaymentMethodAttached(paymentMethod: any) {
    this.logger.log(`Payment method attached: ${paymentMethod.id}`);

    // Find user by Stripe customer ID
    if (paymentMethod.customer) {
      const user = await this.userRepository.findOne({
        where: { stripeCustomerId: paymentMethod.customer },
      });

      if (user) {
        // Send notification that payment method was added
        await this.notificationsService.create({
          userId: user.id,
          type: 'payment',
          title: 'Payment Method Added',
          message: `A new ${paymentMethod.type} payment method ending in ${paymentMethod.card?.last4 || 'xxxx'} has been added to your account.`,
          priority: 'low',
        });

        this.logger.log(`Payment method notification sent to user ${user.id}`);
      }
    }
  }

  /**
   * Helper method to map Stripe subscription status to internal status
   */
  private mapStripeStatusToInternal(stripeStatus: string): SubscriptionStatus {
    const statusMap: Record<string, SubscriptionStatus> = {
      active: SubscriptionStatus.ACTIVE,
      canceled: SubscriptionStatus.CANCELED,
      past_due: SubscriptionStatus.PAST_DUE,
      trialing: SubscriptionStatus.TRIALING,
      incomplete: SubscriptionStatus.PAST_DUE,
      incomplete_expired: SubscriptionStatus.EXPIRED,
      unpaid: SubscriptionStatus.PAST_DUE,
    };

    return statusMap[stripeStatus] || SubscriptionStatus.ACTIVE;
  }
}
