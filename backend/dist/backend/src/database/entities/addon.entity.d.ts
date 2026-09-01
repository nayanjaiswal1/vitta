import { BaseEntity } from '../common/base.entity';
import { AddonCatalog } from './addon-catalog.entity';
import { AddonKind, AddonStatus } from './enums';
import { User } from './user.entity';
export declare class Addon extends BaseEntity {
    userId: string;
    user: User;
    catalogId: string | null;
    catalog: AddonCatalog | null;
    name: string;
    kind: AddonKind;
    status: AddonStatus;
    price: number;
    currency: string;
    isRecurring: boolean;
    quantity: number | null;
    unit: string | null;
    stripeSubscriptionItemId: string | null;
    validFrom: Date | null;
    validUntil: Date | null;
    purchasedAt: Date | null;
    canceledAt: Date | null;
    metadata: Record<string, unknown> | null;
}
