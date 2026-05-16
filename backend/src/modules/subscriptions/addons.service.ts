import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Addon, AddonKind, AddonStatus, AddonCatalog, User } from '@database/entities';
import { StripeService } from '../payments/stripe.service';

export interface PurchaseAddonDto {
  addonId: string;
  quantity?: number;
  paymentMethodId?: string;
}

export interface CreateAddonDto {
  name: string;
  description?: string;
  kind: AddonKind;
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

  async getAvailableAddons(): Promise<AddonCatalog[]> {
    return this.addonCatalogRepository.find({
      order: { sortOrder: 'ASC', createdAt: 'DESC' },
    });
  }

  async getUserAddons(userId: string): Promise<Addon[]> {
    return this.addonRepository.find({
      where: { userId, status: AddonStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });
  }

  async purchaseAddon(userId: string, dto: PurchaseAddonDto): Promise<Addon> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const addonDetails = await this.addonCatalogRepository.findOne({
      where: { id: dto.addonId },
    });
    if (!addonDetails) throw new NotFoundException('Addon not found');

    try {
      let stripeCustomerId = user.stripeCustomerId;

      if (!stripeCustomerId) {
        const customer = await this.stripeService.createCustomer({
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          metadata: { userId: user.id },
        });
        stripeCustomerId = customer.id;
        user.stripeCustomerId = stripeCustomerId;
        await this.userRepository.save(user);
      }

      const now = new Date();
      const validUntil = new Date();
      validUntil.setMonth(validUntil.getMonth() + 1);

      const addon = this.addonRepository.create({
        userId,
        catalogId: dto.addonId,
        name: addonDetails.name,
        kind: addonDetails.kind,
        status: AddonStatus.ACTIVE,
        price: addonDetails.price,
        currency: 'USD',
        isRecurring: addonDetails.isRecurring,
        quantity: dto.quantity ?? addonDetails.quantity,
        unit: addonDetails.unit,
        validFrom: now,
        validUntil,
        purchasedAt: now,
        metadata: { addonCatalogId: dto.addonId },
      });

      const savedAddon = await this.addonRepository.save(addon);

      const paymentIntent = await this.stripeService.createPaymentIntent({
        amount: Math.round(Number(addonDetails.price) * 100),
        currency: 'usd',
        customer: stripeCustomerId,
        paymentMethod: dto.paymentMethodId,
        metadata: { addonId: savedAddon.id, userId, addonCatalogId: dto.addonId },
        description: `Purchase of ${addonDetails.name} addon`,
        confirm: !!dto.paymentMethodId,
      });

      if (paymentIntent.status === 'succeeded') {
        savedAddon.status = AddonStatus.ACTIVE;
        savedAddon.purchasedAt = new Date();
        await this.addonRepository.save(savedAddon);
      } else if (
        paymentIntent.status !== 'requires_action' &&
        paymentIntent.status !== 'requires_payment_method'
      ) {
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

  async cancelAddon(userId: string, addonId: string): Promise<Addon> {
    const addon = await this.addonRepository.findOne({ where: { id: addonId, userId } });
    if (!addon) throw new NotFoundException('Addon not found');
    if (addon.status === AddonStatus.CANCELED)
      throw new BadRequestException('Addon is already canceled');

    addon.status = AddonStatus.CANCELED;
    addon.canceledAt = new Date();
    return this.addonRepository.save(addon);
  }

  async getEffectiveLimits(userId: string, baseLimits: any): Promise<any> {
    const addons = await this.getUserAddons(userId);
    const effectiveLimits = { ...baseLimits };

    for (const addon of addons) {
      if (addon.status !== AddonStatus.ACTIVE) continue;

      switch (addon.kind) {
        case AddonKind.EXTRA_STORAGE:
          if (
            effectiveLimits.maxStorageGB !== null &&
            typeof effectiveLimits.maxStorageGB === 'number'
          ) {
            effectiveLimits.maxStorageGB += addon.quantity ?? 0;
          }
          break;
        case AddonKind.EXTRA_TRANSACTIONS:
          if (
            effectiveLimits.maxTransactionsPerMonth !== null &&
            typeof effectiveLimits.maxTransactionsPerMonth === 'number'
          ) {
            effectiveLimits.maxTransactionsPerMonth += addon.quantity ?? 0;
          }
          break;
        case AddonKind.EXTRA_API_CALLS:
          if (
            effectiveLimits.maxApiCallsPerMonth !== null &&
            typeof effectiveLimits.maxApiCallsPerMonth === 'number'
          ) {
            effectiveLimits.maxApiCallsPerMonth += addon.quantity ?? 0;
          }
          break;
        case AddonKind.EXTRA_USERS:
          if (typeof effectiveLimits.maxUsers === 'number') {
            effectiveLimits.maxUsers += addon.quantity ?? 0;
          }
          break;
        case AddonKind.EXTRA_REPORTS:
          effectiveLimits.maxReportsPerMonth = null;
          break;
      }
    }

    return effectiveLimits;
  }

  async updateExpiredAddons(): Promise<void> {
    const now = new Date();
    const expiredAddons = await this.addonRepository.find({
      where: { status: AddonStatus.ACTIVE },
    });

    for (const addon of expiredAddons) {
      if (addon.validUntil && addon.validUntil < now) {
        addon.status = AddonStatus.EXPIRED;
        await this.addonRepository.save(addon);
      }
    }
  }
}
