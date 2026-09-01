import { RawBodyRequest } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Request } from 'express';
import { StripeService } from './stripe.service';
import { Subscription, Invoice, Addon, User } from '@database/entities';
import { MailService } from '../mail/mail.service';
import { NotificationsService } from '../notifications/notifications.service';
export declare class StripeWebhookController {
    private stripeService;
    private subscriptionRepository;
    private invoiceRepository;
    private addonRepository;
    private userRepository;
    private readonly mailService;
    private readonly notificationsService;
    private readonly logger;
    constructor(stripeService: StripeService, subscriptionRepository: Repository<Subscription>, invoiceRepository: Repository<Invoice>, addonRepository: Repository<Addon>, userRepository: Repository<User>, mailService: MailService, notificationsService: NotificationsService);
    handleWebhook(signature: string, request: RawBodyRequest<Request>): Promise<{
        received: boolean;
        error?: undefined;
    } | {
        received: boolean;
        error: any;
    }>;
    private handlePaymentIntentSucceeded;
    private handlePaymentIntentFailed;
    private handleSubscriptionCreated;
    private handleSubscriptionUpdated;
    private handleSubscriptionDeleted;
    private handleTrialWillEnd;
    private handleInvoicePaid;
    private handleInvoicePaymentFailed;
    private handleCustomerCreated;
    private handleCustomerUpdated;
    private handlePaymentMethodAttached;
    private mapStripeStatusToInternal;
}
