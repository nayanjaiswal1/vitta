import { BaseEntity } from '../common/base.entity';
import { PromoCodeKind, PromoCodeStatus, SubscriptionTier } from './enums';
import { User } from './user.entity';
export declare class PromoCode extends BaseEntity {
    code: string;
    kind: PromoCodeKind;
    discountValue: number | null;
    freeTrialDays: number | null;
    description: string | null;
    maxUses: number | null;
    currentUses: number;
    maxUsesPerUser: number | null;
    validFrom: Date | null;
    validUntil: Date | null;
    minimumPurchaseAmount: number | null;
    applicableTiers: SubscriptionTier[];
    status: PromoCodeStatus;
    createdByUserId: string | null;
    createdByUser: User | null;
    metadata: Record<string, unknown> | null;
}
