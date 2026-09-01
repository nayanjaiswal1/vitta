import { BaseEntity } from '../common/base.entity';
import { BillingCycle, SubscriptionStatus, SubscriptionTier } from './enums';
import { User } from './user.entity';
export declare class Subscription extends BaseEntity {
    userId: string;
    user: User;
    tier: SubscriptionTier;
    status: SubscriptionStatus;
    billingCycle: BillingCycle | null;
    price: number | null;
    currency: string;
    stripeSubscriptionId: string | null;
    stripePriceId: string | null;
    currentPeriodStart: Date | null;
    currentPeriodEnd: Date | null;
    trialStart: Date | null;
    trialEnd: Date | null;
    canceledAt: Date | null;
    cancelAtPeriodEnd: boolean;
    metadata: Record<string, unknown> | null;
}
