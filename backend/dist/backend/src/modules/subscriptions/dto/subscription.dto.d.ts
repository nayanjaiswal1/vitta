import { SubscriptionTier, BillingCycle } from '@database/entities';
export declare class UpgradeSubscriptionDto {
    tier: SubscriptionTier;
    billingCycle: BillingCycle;
    paymentMethodId?: string;
    promoCode?: string;
}
export declare class CancelSubscriptionDto {
    cancelAtPeriodEnd?: boolean;
    reason?: string;
}
export declare class ReactivateSubscriptionDto {
    billingCycle?: BillingCycle;
}
export declare class UpdatePaymentMethodDto {
    paymentMethodId: string;
}
export declare class ApplyPromoCodeDto {
    code: string;
    amount?: number;
    subscriptionTier?: SubscriptionTier;
}
