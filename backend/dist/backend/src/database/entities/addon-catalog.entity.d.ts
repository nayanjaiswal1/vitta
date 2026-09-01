import { BaseEntity } from '../common/base.entity';
import { AddonKind, BillingCycle } from './enums';
export declare class AddonCatalog extends BaseEntity {
    slug: string;
    name: string;
    description: string | null;
    kind: AddonKind;
    price: number;
    currency: string;
    quantity: number | null;
    unit: string | null;
    isRecurring: boolean;
    billingCycle: BillingCycle | null;
    validityDays: number | null;
    isActive: boolean;
    sortOrder: number;
    stripePriceId: string | null;
    metadata: Record<string, unknown> | null;
}
