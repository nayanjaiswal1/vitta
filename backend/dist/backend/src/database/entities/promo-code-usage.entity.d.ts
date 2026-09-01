import { BaseEntity } from '../common/base.entity';
import { PromoCode } from './promo-code.entity';
import { User } from './user.entity';
export declare class PromoCodeUsage extends BaseEntity {
    promoCodeId: string;
    promoCode: PromoCode;
    userId: string;
    user: User;
    discountApplied: number;
    originalAmount: number;
    finalAmount: number;
    currency: string;
    invoiceId: string | null;
    metadata: Record<string, unknown> | null;
}
