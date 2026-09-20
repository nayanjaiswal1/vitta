import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

@Injectable()
export class StripeService {
  private stripe: Stripe;
  private readonly logger = new Logger(StripeService.name);

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!apiKey) {
      this.logger.warn('Stripe API key not configured. Payment processing will not work.');
      return;
    }

    this.stripe = new Stripe(apiKey, {
      // Pinned intentionally: the installed `stripe` SDK's types only allow
      // its own newest API version literal, but this account is provisioned
      // against 2025-12-15.clover and bumping the pin is a real behavioral
      // change (Stripe API versions can alter payload shapes) that needs its
      // own review, not a silent type-error fix.
      apiVersion: '2025-12-15.clover' as Stripe.LatestApiVersion,
      typescript: true,
    });

    this.logger.log('Stripe service initialized successfully');
  }

  /**
   * Create a Stripe customer
   */
  async createCustomer(params: {
    email: string;
    name: string;
    metadata?: Stripe.MetadataParam;
  }): Promise<Stripe.Customer> {
    return this.stripe.customers.create({
      email: params.email,
      name: params.name,
      metadata: params.metadata || {},
    });
  }

  /**
   * Update a Stripe customer
   */
  async updateCustomer(
    customerId: string,
    params: Stripe.CustomerUpdateParams,
  ): Promise<Stripe.Customer> {
    return this.stripe.customers.update(customerId, params);
  }

  /**
   * Create a payment intent for one-time payments (addons, etc.)
   */
  async createPaymentIntent(params: {
    amount: number; // Amount in cents
    currency: string;
    customer?: string;
    paymentMethod?: string;
    metadata?: Stripe.MetadataParam;
    description?: string;
    confirm?: boolean;
  }): Promise<Stripe.PaymentIntent> {
    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(params.amount), // Ensure integer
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
        paymentIntentParams.return_url = this.configService.get<string>(
          'STRIPE_RETURN_URL',
          'http://localhost:3001/payment/complete',
        );
      }
    }

    return this.stripe.paymentIntents.create(paymentIntentParams);
  }

  /**
   * Confirm a payment intent
   */
  async confirmPaymentIntent(
    paymentIntentId: string,
    params?: Stripe.PaymentIntentConfirmParams,
  ): Promise<Stripe.PaymentIntent> {
    return this.stripe.paymentIntents.confirm(paymentIntentId, params);
  }

  /**
   * Create a subscription
   */
  async createSubscription(params: {
    customer: string;
    priceId: string;
    metadata?: Stripe.MetadataParam;
    trialPeriodDays?: number;
    prorationBehavior?: Stripe.SubscriptionCreateParams.ProrationBehavior;
  }): Promise<Stripe.Subscription> {
    const subscriptionParams: Stripe.SubscriptionCreateParams = {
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

  /**
   * Update a subscription (for upgrades/downgrades)
   */
  async updateSubscription(
    subscriptionId: string,
    params: {
      priceId?: string;
      metadata?: Stripe.MetadataParam;
      prorationBehavior?: Stripe.SubscriptionUpdateParams.ProrationBehavior;
    },
  ): Promise<Stripe.Subscription> {
    const updateParams: Stripe.SubscriptionUpdateParams = {
      metadata: params.metadata,
      proration_behavior: params.prorationBehavior || 'create_prorations',
    };

    if (params.priceId) {
      // Get current subscription to update items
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

  /**
   * Cancel a subscription
   */
  async cancelSubscription(
    subscriptionId: string,
    cancelAtPeriodEnd: boolean = true,
  ): Promise<Stripe.Subscription> {
    if (cancelAtPeriodEnd) {
      return this.stripe.subscriptions.update(subscriptionId, {
        cancel_at_period_end: true,
      });
    } else {
      return this.stripe.subscriptions.cancel(subscriptionId);
    }
  }

  /**
   * Reactivate a canceled subscription
   */
  async reactivateSubscription(subscriptionId: string): Promise<Stripe.Subscription> {
    return this.stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: false,
    });
  }

  /**
   * Create a product (for subscription plans or addons)
   */
  async createProduct(params: {
    name: string;
    description?: string;
    metadata?: Stripe.MetadataParam;
  }): Promise<Stripe.Product> {
    return this.stripe.products.create({
      name: params.name,
      description: params.description,
      metadata: params.metadata || {},
    });
  }

  /**
   * Create a price for a product
   */
  async createPrice(params: {
    product: string;
    unitAmount: number; // Amount in cents
    currency: string;
    recurring?: {
      interval: 'month' | 'year';
      intervalCount?: number;
    };
    metadata?: Stripe.MetadataParam;
  }): Promise<Stripe.Price> {
    const priceParams: Stripe.PriceCreateParams = {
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

  /**
   * Create a payment method
   */
  async attachPaymentMethod(
    paymentMethodId: string,
    customerId: string,
  ): Promise<Stripe.PaymentMethod> {
    return this.stripe.paymentMethods.attach(paymentMethodId, {
      customer: customerId,
    });
  }

  /**
   * Set default payment method
   */
  async setDefaultPaymentMethod(
    customerId: string,
    paymentMethodId: string,
  ): Promise<Stripe.Customer> {
    return this.stripe.customers.update(customerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });
  }

  /**
   * List payment methods for a customer
   */
  async listPaymentMethods(customerId: string): Promise<Stripe.PaymentMethod[]> {
    const paymentMethods = await this.stripe.paymentMethods.list({
      customer: customerId,
      type: 'card',
    });

    return paymentMethods.data;
  }

  /**
   * Detach/remove a payment method
   */
  async detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod> {
    return this.stripe.paymentMethods.detach(paymentMethodId);
  }

  /**
   * Retrieve an invoice
   */
  async retrieveInvoice(invoiceId: string): Promise<Stripe.Invoice> {
    return this.stripe.invoices.retrieve(invoiceId);
  }

  /**
   * List invoices for a customer
   */
  async listInvoices(customerId: string, limit: number = 100): Promise<Stripe.Invoice[]> {
    const invoices = await this.stripe.invoices.list({
      customer: customerId,
      limit,
    });

    return invoices.data;
  }

  /**
   * Create a Stripe Checkout Session (for hosted payment page)
   */
  async createCheckoutSession(params: {
    customer?: string;
    priceId: string;
    successUrl: string;
    cancelUrl: string;
    metadata?: Stripe.MetadataParam;
    mode?: 'payment' | 'subscription';
  }): Promise<Stripe.Checkout.Session> {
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

  /**
   * Handle incoming webhook events
   */
  constructWebhookEvent(body: Buffer, signature: string): Stripe.Event {
    const webhookSecret = this.configService.get<string>('STRIPE_WEBHOOK_SECRET');

    if (!webhookSecret) {
      throw new Error('Stripe webhook secret not configured');
    }

    return this.stripe.webhooks.constructEvent(body, signature, webhookSecret);
  }

  /**
   * Create a portal session (for customers to manage their subscription)
   */
  async createPortalSession(params: {
    customer: string;
    returnUrl: string;
  }): Promise<Stripe.BillingPortal.Session> {
    return this.stripe.billingPortal.sessions.create({
      customer: params.customer,
      return_url: params.returnUrl,
    });
  }
}
