import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import {
  PromoCode,
  PromoCodeType,
  PromoCodeStatus,
} from '../../database/entities/promo-code.entity';
import { PromoCodeUsage } from '../../database/entities/promo-code-usage.entity';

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

@Injectable()
export class PromoCodeService {
  constructor(
    @InjectRepository(PromoCode)
    private promoCodeRepository: Repository<PromoCode>,
    @InjectRepository(PromoCodeUsage)
    private promoCodeUsageRepository: Repository<PromoCodeUsage>,
  ) {}

  /**
   * Validate a promo code for a user and purchase
   */
  async validatePromoCode(dto: ApplyPromoCodeDto): Promise<ValidatePromoCodeResult> {
    const promoCode = await this.promoCodeRepository.findOne({
      where: { code: dto.code.toUpperCase() },
    });

    if (!promoCode) {
      return { isValid: false, error: 'Invalid promo code' };
    }

    // Check if promo code is active
    if (promoCode.status !== PromoCodeStatus.ACTIVE) {
      return { isValid: false, error: 'Promo code is not active' };
    }

    // Check validity dates
    const now = new Date();
    if (promoCode.validFrom && promoCode.validFrom > now) {
      return { isValid: false, error: 'Promo code is not yet valid' };
    }
    if (promoCode.validUntil && promoCode.validUntil < now) {
      return { isValid: false, error: 'Promo code has expired' };
    }

    // Check max uses
    if (promoCode.maxUses && promoCode.currentUses >= promoCode.maxUses) {
      return { isValid: false, error: 'Promo code has reached maximum uses' };
    }

    // Check minimum purchase amount
    if (promoCode.minimumPurchaseAmount && dto.amount < promoCode.minimumPurchaseAmount) {
      return {
        isValid: false,
        error: `Minimum purchase amount is $${promoCode.minimumPurchaseAmount}`,
      };
    }

    // Check applicable tiers
    if (
      promoCode.applicableTiers &&
      promoCode.applicableTiers.length > 0 &&
      dto.subscriptionTier
    ) {
      if (!promoCode.applicableTiers.includes(dto.subscriptionTier)) {
        return {
          isValid: false,
          error: 'Promo code is not applicable to this subscription tier',
        };
      }
    }

    // Check max uses per user
    if (promoCode.maxUsesPerUser) {
      const userUsageCount = await this.promoCodeUsageRepository.count({
        where: { promoCodeId: promoCode.id, userId: dto.userId },
      });

      if (userUsageCount >= promoCode.maxUsesPerUser) {
        return {
          isValid: false,
          error: 'You have already used this promo code the maximum number of times',
        };
      }
    }

    // Calculate discount
    let discountAmount = 0;
    if (promoCode.type === PromoCodeType.PERCENTAGE) {
      discountAmount = (dto.amount * promoCode.discountValue) / 100;
    } else if (promoCode.type === PromoCodeType.FIXED_AMOUNT) {
      discountAmount = Math.min(promoCode.discountValue, dto.amount);
    } else if (promoCode.type === PromoCodeType.FREE_TRIAL) {
      // Free trial doesn't apply a discount, but extends trial period
      discountAmount = 0;
    }

    const finalAmount = Math.max(0, dto.amount - discountAmount);

    return {
      isValid: true,
      promoCode,
      discountAmount,
      finalAmount,
    };
  }

  /**
   * Apply a promo code (record usage)
   */
  async applyPromoCode(
    dto: ApplyPromoCodeDto,
    metadata?: Record<string, any>,
  ): Promise<PromoCodeUsage> {
    const validation = await this.validatePromoCode(dto);

    if (!validation.isValid) {
      throw new BadRequestException(validation.error);
    }

    // Record usage
    const usage = this.promoCodeUsageRepository.create({
      promoCodeId: validation.promoCode.id,
      userId: dto.userId,
      discountApplied: validation.discountAmount,
      originalAmount: dto.amount,
      finalAmount: validation.finalAmount,
      metadata,
    });

    await this.promoCodeUsageRepository.save(usage);

    // Increment usage count
    await this.promoCodeRepository.increment(
      { id: validation.promoCode.id },
      'currentUses',
      1,
    );

    // Check if promo code should be marked as used up
    const updatedPromoCode = await this.promoCodeRepository.findOne({
      where: { id: validation.promoCode.id },
    });

    if (updatedPromoCode.maxUses && updatedPromoCode.currentUses >= updatedPromoCode.maxUses) {
      await this.promoCodeRepository.update(
        { id: validation.promoCode.id },
        { status: PromoCodeStatus.USED_UP },
      );
    }

    return usage;
  }

  /**
   * Create a new promo code (admin only)
   */
  async createPromoCode(data: Partial<PromoCode>): Promise<PromoCode> {
    const promoCode = this.promoCodeRepository.create({
      ...data,
      code: data.code.toUpperCase(),
      status: PromoCodeStatus.ACTIVE,
      currentUses: 0,
    });

    return this.promoCodeRepository.save(promoCode);
  }

  /**
   * Get all promo codes (admin only)
   */
  async getAllPromoCodes(): Promise<PromoCode[]> {
    return this.promoCodeRepository.find({
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Disable a promo code
   */
  async disablePromoCode(id: string): Promise<PromoCode> {
    const promoCode = await this.promoCodeRepository.findOne({ where: { id } });

    if (!promoCode) {
      throw new NotFoundException('Promo code not found');
    }

    promoCode.status = PromoCodeStatus.DISABLED;
    return this.promoCodeRepository.save(promoCode);
  }

  /**
   * Get promo code usage statistics
   */
  async getPromoCodeStats(id: string) {
    const promoCode = await this.promoCodeRepository.findOne({ where: { id } });

    if (!promoCode) {
      throw new NotFoundException('Promo code not found');
    }

    const usages = await this.promoCodeUsageRepository.find({
      where: { promoCodeId: id },
      relations: ['user'],
      order: { usedAt: 'DESC' },
    });

    const totalDiscountGiven = usages.reduce(
      (sum, usage) => sum + Number(usage.discountApplied),
      0,
    );
    const totalRevenue = usages.reduce((sum, usage) => sum + Number(usage.finalAmount), 0);

    return {
      promoCode,
      usages,
      stats: {
        totalUses: usages.length,
        totalDiscountGiven,
        totalRevenue,
        averageDiscount: usages.length > 0 ? totalDiscountGiven / usages.length : 0,
      },
    };
  }
}
