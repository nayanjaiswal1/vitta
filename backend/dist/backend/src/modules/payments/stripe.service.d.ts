import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
export declare class StripeService {
    private configService;
    private stripe;
    private readonly logger;
    constructor(configService: ConfigService);
    createCustomer(params: {
        email: string;
        name: string;
        metadata?: Stripe.MetadataParam;
    }): Promise<Stripe.Customer>;
    updateCustomer(customerId: string, params: Stripe.CustomerUpdateParams): Promise<Stripe.Customer>;
    createPaymentIntent(params: {
        amount: number;
        currency: string;
        customer?: string;
        paymentMethod?: string;
        metadata?: Stripe.MetadataParam;
        description?: string;
        confirm?: boolean;
    }): Promise<Stripe.PaymentIntent>;
    confirmPaymentIntent(paymentIntentId: string, params?: Stripe.PaymentIntentConfirmParams): Promise<Stripe.PaymentIntent>;
    createSubscription(params: {
        customer: string;
        priceId: string;
        metadata?: Stripe.MetadataParam;
        trialPeriodDays?: number;
        prorationBehavior?: Stripe.SubscriptionCreateParams.ProrationBehavior;
    }): Promise<Stripe.Subscription>;
    updateSubscription(subscriptionId: string, params: {
        priceId?: string;
        metadata?: Stripe.MetadataParam;
        prorationBehavior?: Stripe.SubscriptionUpdateParams.ProrationBehavior;
    }): Promise<Stripe.Subscription>;
    cancelSubscription(subscriptionId: string, cancelAtPeriodEnd?: boolean): Promise<Stripe.Subscription>;
    reactivateSubscription(subscriptionId: string): Promise<Stripe.Subscription>;
    createProduct(params: {
        name: string;
        description?: string;
        metadata?: Stripe.MetadataParam;
    }): Promise<Stripe.Product>;
    createPrice(params: {
        product: string;
        unitAmount: number;
        currency: string;
        recurring?: {
            interval: 'month' | 'year';
            intervalCount?: number;
        };
        metadata?: Stripe.MetadataParam;
    }): Promise<Stripe.Price>;
    attachPaymentMethod(paymentMethodId: string, customerId: string): Promise<Stripe.PaymentMethod>;
    setDefaultPaymentMethod(customerId: string, paymentMethodId: string): Promise<Stripe.Customer>;
    listPaymentMethods(customerId: string): Promise<Stripe.PaymentMethod[]>;
    detachPaymentMethod(paymentMethodId: string): Promise<Stripe.PaymentMethod>;
    retrieveInvoice(invoiceId: string): Promise<Stripe.Invoice>;
    listInvoices(customerId: string, limit?: number): Promise<Stripe.Invoice[]>;
    createCheckoutSession(params: {
        customer?: string;
        priceId: string;
        successUrl: string;
        cancelUrl: string;
        metadata?: Stripe.MetadataParam;
        mode?: 'payment' | 'subscription';
    }): Promise<Stripe.Checkout.Session>;
    constructWebhookEvent(body: Buffer, signature: string): Stripe.Event;
    createPortalSession(params: {
        customer: string;
        returnUrl: string;
    }): Promise<Stripe.BillingPortal.Session>;
}
