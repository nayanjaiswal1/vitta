import { Repository } from 'typeorm';
import { PromoCode, PromoCodeUsage } from '@database/entities';
export interface ApplyPromoCodeDto {
    code: string;
    userId: string;
    amount: number;
    subscriptionTier?: string;
}
export interface ValidatePromoCodeResult {
    isValid: boolean;
    promoCode?: PromoCode;
    discountAmount?: number;
    finalAmount?: number;
    error?: string;
}
export declare class PromoCodeService {
    private promoCodeRepository;
    private promoCodeUsageRepository;
    constructor(promoCodeRepository: Repository<PromoCode>, promoCodeUsageRepository: Repository<PromoCodeUsage>);
    validatePromoCode(dto: ApplyPromoCodeDto): Promise<ValidatePromoCodeResult>;
    applyPromoCode(dto: ApplyPromoCodeDto, metadata?: Record<string, any>): Promise<PromoCodeUsage>;
    createPromoCode(data: Partial<PromoCode>): Promise<PromoCode>;
    getAllPromoCodes(): Promise<PromoCode[]>;
    disablePromoCode(id: string): Promise<PromoCode>;
    getPromoCodeStats(id: string): Promise<{
        promoCode: PromoCode;
        usages: PromoCodeUsage[];
        stats: {
            totalUses: number;
            totalDiscountGiven: number;
            totalRevenue: number;
            averageDiscount: number;
        };
    }>;
}
