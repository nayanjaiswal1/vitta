import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Addon, AddonType, AddonStatus } from '../../database/entities/addon.entity';
import { AddonCatalog } from '../../database/entities/addon-catalog.entity';
import { User } from '../../database/entities/user.entity';
import { StripeService } from '../payments/stripe.service';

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
  private readonly logger = new Logger(AddonsService.name);

  constructor(
    @InjectRepository(Addon)
    private addonRepository: Repository<Addon>,
    @InjectRepository(AddonCatalog)
    private addonCatalogRepository: Repository<AddonCatalog>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private stripeService: StripeService,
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

    try {
      // Ensure user has a Stripe customer ID
      let stripeCustomerId = user.stripeCustomerId;

      if (!stripeCustomerId) {
        this.logger.log(`Creating Stripe customer for user ${userId}`);
        const customer = await this.stripeService.createCustomer({
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          metadata: {
            userId: user.id,
          },
        });

        stripeCustomerId = customer.id;
        user.stripeCustomerId = stripeCustomerId;
        await this.userRepository.save(user);
      }

      // Create addon record first (in pending state)
      const now = new Date();
      const validUntil = new Date();
      validUntil.setMonth(validUntil.getMonth() + 1); // Default 1 month validity

      const addon = this.addonRepository.create({
        userId,
        name: addonDetails.name,
        description: addonDetails.description,
        type: addonDetails.type as AddonType,
        status: AddonStatus.ACTIVE, // Will be activated by webhook on payment success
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

      const savedAddon = await this.addonRepository.save(addon);

      // Process payment via Stripe
      this.logger.log(`Creating payment intent for addon purchase: ${addonDetails.name}`);

      const paymentIntent = await this.stripeService.createPaymentIntent({
        amount: Math.round(addonDetails.price * 100), // Convert to cents
        currency: 'usd',
        customer: stripeCustomerId,
        paymentMethod: dto.paymentMethodId,
        metadata: {
          addonId: savedAddon.id,
          userId,
          addonCatalogId: dto.addonId,
        },
        description: `Purchase of ${addonDetails.name} addon`,
        confirm: dto.paymentMethodId ? true : false, // Auto-confirm if payment method provided
      });

      // Check payment status
      if (paymentIntent.status === 'succeeded') {
        savedAddon.status = AddonStatus.ACTIVE;
        savedAddon.purchasedAt = new Date();
        await this.addonRepository.save(savedAddon);
        this.logger.log(`Addon purchase successful for user ${userId}`);
      } else if (
        paymentIntent.status === 'requires_action' ||
        paymentIntent.status === 'requires_payment_method'
      ) {
        // Payment requires additional action (3D Secure, etc.)
        // The webhook will handle the final activation
        this.logger.log(`Payment requires additional action for addon ${savedAddon.id}`);
      } else {
        // Payment failed
        await this.addonRepository.remove(savedAddon);
        throw new BadRequestException(`Payment failed with status: ${paymentIntent.status}`);
      }

      return savedAddon;
    } catch (error) {
      this.logger.error(`Failed to purchase addon for user ${userId}`, error.stack);
      throw new BadRequestException(
        `Failed to purchase addon: ${error.message || 'Unknown error'}`,
      );
    }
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
        case AddonType.EXTRA_STORAGE:
          if (
            effectiveLimits.maxStorageGB !== null &&
            typeof effectiveLimits.maxStorageGB === 'number'
          ) {
            effectiveLimits.maxStorageGB += addon.quantity || 0; // Already in GB
          }
          break;

        case AddonType.EXTRA_TRANSACTIONS:
          if (
            effectiveLimits.maxTransactionsPerMonth !== null &&
            typeof effectiveLimits.maxTransactionsPerMonth === 'number'
          ) {
            effectiveLimits.maxTransactionsPerMonth += addon.quantity || 0;
          }
          break;

        case AddonType.EXTRA_API_CALLS:
          if (
            effectiveLimits.maxApiCallsPerMonth !== null &&
            typeof effectiveLimits.maxApiCallsPerMonth === 'number'
          ) {
            effectiveLimits.maxApiCallsPerMonth += addon.quantity || 0;
          }
          break;

        case AddonType.EXTRA_USERS:
          if (typeof effectiveLimits.maxUsers === 'number') {
            effectiveLimits.maxUsers += addon.quantity || 0;
          }
          break;

        case AddonType.EXTRA_REPORTS:
          effectiveLimits.maxReportsPerMonth = null; // null = unlimited reports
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
