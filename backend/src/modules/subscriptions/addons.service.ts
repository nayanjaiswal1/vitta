import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Addon, AddonType, AddonStatus } from '../../database/entities/addon.entity';
import { AddonCatalog } from '../../database/entities/addon-catalog.entity';
import { User } from '../../database/entities/user.entity';

export interface PurchaseAddonDto {
  addonId: string;
  quantity?: number;
  paymentMethodId?: string;
}

export interface CreateAddonDto {
  name: string;
  description?: string;
  type: AddonType;
  price: number;
  quantity?: number;
  unit?: string;
  isRecurring?: boolean;
  validityDays?: number;
}

@Injectable()
export class AddonsService {
  constructor(
    @InjectRepository(Addon)
    private addonRepository: Repository<Addon>,
    @InjectRepository(AddonCatalog)
    private addonCatalogRepository: Repository<AddonCatalog>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * Get available addons that can be purchased
   */
  async getAvailableAddons(): Promise<AddonCatalog[]> {
    return this.addonCatalogRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  /**
   * Get user's purchased addons
   */
  async getUserAddons(userId: string): Promise<Addon[]> {
    return this.addonRepository.find({
      where: { userId, status: AddonStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Purchase an addon
   */
  async purchaseAddon(userId: string, dto: PurchaseAddonDto): Promise<Addon> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get addon details from catalog
    const addonDetails = await this.addonCatalogRepository.findOne({
      where: { id: dto.addonId, isActive: true },
    });

    if (!addonDetails) {
      throw new NotFoundException('Addon not found');
    }

    // TODO: Process payment via Stripe
    // Example:
    // const paymentIntent = await this.stripeService.createPaymentIntent({
    //   amount: Math.round(addonDetails.price * 100), // Convert to cents
    //   currency: addonDetails.currency.toLowerCase(),
    //   customer: user.stripeCustomerId,
    //   paymentMethod: dto.paymentMethodId,
    //   metadata: { addonId: dto.addonId, userId },
    // });
    //
    // if (paymentIntent.status !== 'succeeded') {
    //   throw new BadRequestException('Payment failed');
    // }

    // Create addon record
    const now = new Date();
    const validUntil = new Date();
    validUntil.setMonth(validUntil.getMonth() + 1); // Default 1 month validity

    const addon = this.addonRepository.create({
      userId,
      name: addonDetails.name,
      description: addonDetails.description,
      type: addonDetails.type as any as AddonType,
      status: AddonStatus.ACTIVE,
      price: addonDetails.price,
      currency: 'USD',
      isRecurring: addonDetails.isRecurring,
      quantity: dto.quantity || addonDetails.quantity,
      unit: addonDetails.unit,
      validFrom: now,
      validUntil: validUntil,
      purchasedAt: now,
      metadata: {
        addonId: dto.addonId,
      },
    });

    return await this.addonRepository.save(addon);
  }

  /**
   * Cancel an addon
   */
  async cancelAddon(userId: string, addonId: string): Promise<Addon> {
    const addon = await this.addonRepository.findOne({
      where: { id: addonId, userId },
    });

    if (!addon) {
      throw new NotFoundException('Addon not found');
    }

    if (addon.status === AddonStatus.CANCELED) {
      throw new BadRequestException('Addon is already canceled');
    }

    addon.status = AddonStatus.CANCELED;
    addon.canceledAt = new Date();

    return this.addonRepository.save(addon);
  }

  /**
   * Get effective limits including addons
   * This combines base subscription limits with addon bonuses
   */
  async getEffectiveLimits(userId: string, baseLimits: any): Promise<any> {
    const addons = await this.getUserAddons(userId);
    const effectiveLimits = { ...baseLimits };

    // Apply addon bonuses
    for (const addon of addons) {
      if (addon.status !== AddonStatus.ACTIVE) continue;

      switch (addon.type) {
        case AddonType.STORAGE:
          if (effectiveLimits.maxStorage !== Infinity) {
            effectiveLimits.maxStorage += (addon.quantity || 0) * 1024 * 1024 * 1024; // Convert GB to bytes
          }
          break;

        case AddonType.TRANSACTIONS:
          if (effectiveLimits.maxTransactions !== Infinity) {
            effectiveLimits.maxTransactions += addon.quantity || 0;
          }
          break;

        case AddonType.API_CALLS:
          if (effectiveLimits.maxApiCalls !== Infinity) {
            effectiveLimits.maxApiCalls += addon.quantity || 0;
          }
          break;

        case AddonType.USERS:
          if (effectiveLimits.maxUsers !== Infinity) {
            effectiveLimits.maxUsers += addon.quantity || 0;
          }
          break;

        case AddonType.REPORTS:
          effectiveLimits.maxReports = Infinity; // Unlimited reports addon
          break;
      }
    }

    return effectiveLimits;
  }

  /**
   * Check and update expired addons
   */
  async updateExpiredAddons(): Promise<void> {
    const now = new Date();

    const expiredAddons = await this.addonRepository.find({
      where: {
        status: AddonStatus.ACTIVE,
      },
    });

    for (const addon of expiredAddons) {
      if (addon.validUntil && addon.validUntil < now) {
        addon.status = AddonStatus.EXPIRED;
        await this.addonRepository.save(addon);
      }
    }
  }
}
