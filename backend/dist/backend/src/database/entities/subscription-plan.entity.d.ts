import { BaseEntity } from '../common/base.entity';
import { SubscriptionTier } from './enums';
export declare class SubscriptionPlan extends BaseEntity {
    tier: SubscriptionTier;
    name: string;
    description: string | null;
    monthlyPrice: number;
    yearlyPrice: number;
    currency: string;
    limits: Record<string, number | null> | null;
    features: string[];
    isActive: boolean;
    isPopular: boolean;
    sortOrder: number;
    stripeMonthlyPriceId: string | null;
    stripeYearlyPriceId: string | null;
}
