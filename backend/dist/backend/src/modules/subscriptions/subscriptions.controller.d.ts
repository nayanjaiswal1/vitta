import { SubscriptionsService } from './subscriptions.service';
import { AddonsService, PurchaseAddonDto } from './addons.service';
import { PromoCodeService } from './promo-code.service';
import { UpgradeSubscriptionDto, CancelSubscriptionDto, ReactivateSubscriptionDto, UpdatePaymentMethodDto, ApplyPromoCodeDto } from './dto/subscription.dto';
import { StripeService } from '../payments/stripe.service';
export declare class SubscriptionsController {
    private readonly subscriptionsService;
    private readonly addonsService;
    private readonly promoCodeService;
    private readonly stripeService;
    constructor(subscriptionsService: SubscriptionsService, addonsService: AddonsService, promoCodeService: PromoCodeService, stripeService: StripeService);
    getCurrentSubscription(req: any): Promise<any>;
    getUsage(req: any): Promise<any>;
    upgradeSubscription(req: any, upgradeDto: UpgradeSubscriptionDto): Promise<any>;
    cancelSubscription(req: any, cancelDto: CancelSubscriptionDto): Promise<any>;
    reactivateSubscription(req: any, reactivateDto: ReactivateSubscriptionDto): Promise<any>;
    getBillingHistory(req: any): Promise<import("../../database/entities").Invoice[]>;
    getInvoice(req: any, invoiceId: string): Promise<import("../../database/entities").Invoice>;
    updatePaymentMethod(req: any, paymentDto: UpdatePaymentMethodDto): Promise<{
        success: boolean;
        message: string;
    }>;
    applyPromoCode(req: any, promoDto: ApplyPromoCodeDto): Promise<{
        success: boolean;
        error: string;
        message?: undefined;
        discount?: undefined;
        finalAmount?: undefined;
        promoCode?: undefined;
    } | {
        success: boolean;
        message: string;
        discount: number;
        finalAmount: number;
        promoCode: {
            code: string;
            type: import("../../database/entities").PromoCodeKind;
            freeTrialDays: number;
        };
        error?: undefined;
    }>;
    getPlans(): Promise<{
        plans: ({
            tier: string;
            name: string;
            price: number;
            billingCycle: any;
            features: string[];
            monthlyPrice?: undefined;
            yearlyPrice?: undefined;
        } | {
            tier: string;
            name: string;
            monthlyPrice: number;
            yearlyPrice: number;
            features: string[];
            price?: undefined;
            billingCycle?: undefined;
        })[];
    }>;
    getAvailableAddons(): Promise<import("../../database/entities").AddonCatalog[]>;
    getUserAddons(req: any): Promise<import("../../database/entities").Addon[]>;
    purchaseAddon(req: any, purchaseDto: PurchaseAddonDto): Promise<import("../../database/entities").Addon>;
    cancelAddon(req: any, addonId: string): Promise<import("../../database/entities").Addon>;
}
