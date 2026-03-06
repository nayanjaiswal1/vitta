import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  Subscription,
  SubscriptionTier,
  SubscriptionStatus,
  BillingCycle,
} from '../../database/entities/subscription.entity';
import { UsageTracking } from '../../database/entities/usage-tracking.entity';
import { Invoice, InvoiceStatus } from '../../database/entities/invoice.entity';
import { User } from '../../database/entities/user.entity';
import { FeatureAccessService } from '../../common/services/feature-access.service';

interface StripeSubscriptionResponse {
  id: string;
  status: string;
  current_period_start: number;
  current_period_end: number;
  trial_start?: number;
  trial_end?: number;
}
import {
  FeatureFlag,
  getTierLimits,
  AddonType,
  TierLimits,
} from '../../common/config/subscription-config';
import {
  UpgradeSubscriptionDto,
  CancelSubscriptionDto,
  ReactivateSubscriptionDto,
  UpdatePaymentMethodDto,
} from './dto/subscription.dto';
import { StripeService } from '../payments/stripe.service';

@Injectable()
export class SubscriptionsService {
  private readonly logger = new Logger(SubscriptionsService.name);

  // Stripe Price IDs - These should be created in Stripe Dashboard and stored in environment variables
  // For now, using placeholder constants. In production, load from ConfigService
  private readonly STRIPE_PRICE_IDS = {
    [SubscriptionTier.BASIC]: {
      monthly: process.env.STRIPE_BASIC_MONTHLY_PRICE_ID || 'price_basic_monthly',
      yearly: process.env.STRIPE_BASIC_YEARLY_PRICE_ID || 'price_basic_yearly',
    },
    [SubscriptionTier.PREMIUM]: {
      monthly: process.env.STRIPE_PREMIUM_MONTHLY_PRICE_ID || 'price_premium_monthly',
      yearly: process.env.STRIPE_PREMIUM_YEARLY_PRICE_ID || 'price_premium_yearly',
    },
    [SubscriptionTier.ENTERPRISE]: {
      monthly: process.env.STRIPE_ENTERPRISE_MONTHLY_PRICE_ID || 'price_enterprise_monthly',
      yearly: process.env.STRIPE_ENTERPRISE_YEARLY_PRICE_ID || 'price_enterprise_yearly',
    },
  };

  constructor(
    @InjectRepository(Subscription)
    private subscriptionRepository: Repository<Subscription>,
    @InjectRepository(UsageTracking)
    private usageTrackingRepository: Repository<UsageTracking>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private stripeService: StripeService,
    private featureAccessService: FeatureAccessService,
  ) { }

  /**
   * Get current subscription for a user
   */
  async getCurrentSubscription(userId: string): Promise<any> {
    let subscription = await this.subscriptionRepository.findOne({
      where: { userId },
    });

    // Create default FREE subscription if none exists
    if (!subscription) {
      subscription = await this.createDefaultSubscription(userId);
    }

    const limits = getTierLimits(subscription.tier);
    const isActive =
      subscription.status === SubscriptionStatus.ACTIVE ||
      subscription.status === SubscriptionStatus.TRIALING;

    return {
      id: subscription.id,
      tier: subscription.tier,
      status: subscription.status,
      billingCycle: subscription.billingCycle,
      price: subscription.price,
      currentPeriodStart: subscription.currentPeriodStart,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
      isActive,
      limits,
      createdAt: subscription.createdAt,
      updatedAt: subscription.updatedAt,
    };
  }

  /**
   * Get current usage for a user
   */
  async getUsage(userId: string): Promise<any> {
    const currentPeriod = this.getCurrentPeriod();

    let usage = await this.usageTrackingRepository.findOne({
      where: { userId, period: currentPeriod },
    });

    // Create default usage tracking if none exists
    if (!usage) {
      usage = this.usageTrackingRepository.create({
        userId,
        period: currentPeriod,
      });
      await this.usageTrackingRepository.save(usage);
    }

    return {
      transactionsCount: usage.transactionsCount,
      accountsCount: usage.accountsCount,
      budgetsCount: usage.budgetsCount,
      groupsCount: usage.groupsCount,
      investmentsCount: usage.investmentsCount,
      reportsCount: usage.reportsCount,
      apiCallsCount: usage.apiCallsCount,
      exportsCount: usage.exportsCount,
      importsCount: usage.importsCount,
      storageUsed: Number(usage.storageUsed),
      aiAssistantCalls: usage.aiAssistantCalls,
      advancedAnalyticsViews: usage.advancedAnalyticsViews,
      insightsGenerated: usage.insightsGenerated,
      period: usage.period,
    };
  }

  /**
   * Upgrade subscription
   */
  async upgradeSubscription(userId: string, dto: UpgradeSubscriptionDto): Promise<any> {
    const subscription = await this.subscriptionRepository.findOne({ where: { userId } });
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Validate tier upgrade (can't downgrade to free)
    if (dto.tier === SubscriptionTier.FREE) {
      throw new BadRequestException(
        'Cannot downgrade to FREE tier. Use cancel subscription instead.',
      );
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

        subscription.stripeCustomerId = stripeCustomerId;
      }

      // Get the Stripe Price ID for the selected tier and billing cycle
      const priceId =
        dto.billingCycle === BillingCycle.MONTHLY
          ? this.STRIPE_PRICE_IDS[dto.tier].monthly
          : this.STRIPE_PRICE_IDS[dto.tier].yearly;

      // Set price based on tier
      const pricing = {
        [SubscriptionTier.BASIC]: { monthly: 9.99, yearly: 99.99 },
        [SubscriptionTier.PREMIUM]: { monthly: 29.99, yearly: 299.99 },
        [SubscriptionTier.ENTERPRISE]: { monthly: 99.99, yearly: 999.99 },
      };

      subscription.price =
        dto.billingCycle === BillingCycle.MONTHLY
          ? pricing[dto.tier].monthly
          : pricing[dto.tier].yearly;

      // Check if user already has a Stripe subscription
      if (subscription.stripeSubscriptionId) {
        // Update existing subscription
        this.logger.log(
          `Updating Stripe subscription ${subscription.stripeSubscriptionId} for user ${userId}`,
        );

        const stripeSubscription = await this.stripeService.updateSubscription(
          subscription.stripeSubscriptionId,
          {
            priceId,
            metadata: {
              userId,
              tier: dto.tier,
              billingCycle: dto.billingCycle,
            },
            prorationBehavior: 'create_prorations',
          },
        );

        // Update local subscription record
        subscription.stripePriceId = priceId;
        subscription.currentPeriodStart = new Date(
          (stripeSubscription as unknown as StripeSubscriptionResponse).current_period_start * 1000,
        );
        subscription.currentPeriodEnd = new Date(
          (stripeSubscription as unknown as StripeSubscriptionResponse).current_period_end * 1000,
        );
      } else {
        // Create new subscription
        this.logger.log(`Creating new Stripe subscription for user ${userId}`);

        const stripeSubscription = await this.stripeService.createSubscription({
          customer: stripeCustomerId,
          priceId,
          metadata: {
            userId,
            subscriptionId: subscription.id,
            tier: dto.tier,
            billingCycle: dto.billingCycle,
          },
        }) as unknown as StripeSubscriptionResponse;

        // Update local subscription record
        subscription.stripeSubscriptionId = stripeSubscription.id;
        subscription.stripePriceId = priceId;
        subscription.currentPeriodStart = new Date(
          stripeSubscription.current_period_start * 1000,
        );
        subscription.currentPeriodEnd = new Date(
          stripeSubscription.current_period_end * 1000,
        );

        // Handle trial period
        if (stripeSubscription.status === 'trialing') {
          subscription.status = SubscriptionStatus.TRIALING;
          subscription.trialStart = new Date(stripeSubscription.trial_start! * 1000);
          subscription.trialEnd = new Date(stripeSubscription.trial_end! * 1000);
        }
      }

      const now = new Date();
      subscription.tier = dto.tier;
      subscription.status = SubscriptionStatus.ACTIVE;
      subscription.billingCycle = dto.billingCycle;
      subscription.cancelAtPeriodEnd = false;
      subscription.canceledAt = null;

      await this.subscriptionRepository.save(subscription);

      // Update user's tier
      await this.userRepository.update(userId, {
        subscriptionTier: dto.tier,
      });

      this.logger.log(`Successfully upgraded subscription for user ${userId} to ${dto.tier}`);

      return this.getCurrentSubscription(userId);
    } catch (error) {
      this.logger.error(`Failed to upgrade subscription for user ${userId}`, error.stack);
      throw new BadRequestException(
        `Failed to upgrade subscription: ${error.message || 'Unknown error'}`,
      );
    }
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(userId: string, dto: CancelSubscriptionDto): Promise<any> {
    const subscription = await this.subscriptionRepository.findOne({ where: { userId } });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.tier === SubscriptionTier.FREE) {
      throw new BadRequestException('Cannot cancel FREE subscription');
    }

    if (dto.cancelAtPeriodEnd) {
      // Cancel at period end - subscription remains active until end date
      subscription.cancelAtPeriodEnd = true;
      subscription.canceledAt = new Date();
    } else {
      // Immediate cancellation
      subscription.status = SubscriptionStatus.CANCELED;
      subscription.canceledAt = new Date();
      subscription.tier = SubscriptionTier.FREE;

      // Update user's tier
      await this.userRepository.update(userId, {
        subscriptionTier: SubscriptionTier.FREE,
      });
    }

    await this.subscriptionRepository.save(subscription);

    return this.getCurrentSubscription(userId);
  }

  /**
   * Reactivate canceled subscription
   */
  async reactivateSubscription(userId: string, dto: ReactivateSubscriptionDto): Promise<any> {
    const subscription = await this.subscriptionRepository.findOne({ where: { userId } });

    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }

    if (subscription.status !== SubscriptionStatus.CANCELED && !subscription.cancelAtPeriodEnd) {
      throw new BadRequestException('Subscription is not canceled');
    }

    subscription.status = SubscriptionStatus.ACTIVE;
    subscription.cancelAtPeriodEnd = false;
    subscription.canceledAt = null;

    if (dto.billingCycle) {
      subscription.billingCycle = dto.billingCycle;
    }

    await this.subscriptionRepository.save(subscription);

    return this.getCurrentSubscription(userId);
  }

  /**
   * Get billing history
   */
  async getBillingHistory(userId: string): Promise<Invoice[]> {
    return this.invoiceRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Check if user has access to a feature
   */
  async checkFeatureAccess(userId: string, feature: FeatureFlag): Promise<boolean> {
    const subscription = await this.getCurrentSubscription(userId);
    return this.featureAccessService.canAccessFeature(subscription.tier, feature);
  }

  /**
   * Map TierLimits keys to usage tracking field names
   */
  private mapResourceToUsageField(resource: keyof TierLimits): string {
    const mapping: Partial<Record<keyof TierLimits, string>> = {
      maxTransactionsPerMonth: 'transactionsCount',
      maxTransactionsTotal: 'transactionsCount',
      maxAccounts: 'accountsCount',
      maxBudgets: 'budgetsCount',
      maxCategories: 'categoriesCount',
      maxReportsPerMonth: 'reportsCount',
      maxApiCallsPerMonth: 'apiCallsCount',
      maxExportsPerMonth: 'exportsCount',
      maxStorageGB: 'storageUsed',
      maxInvestmentAccounts: 'investmentsCount',
      maxPortfolios: 'investmentsCount',
      maxWebhooks: 'webhooksCount',
      maxUsers: 'usersCount',
    };

    return mapping[resource] || resource.toString();
  }

  /**
   * Check if user has reached a usage limit
   */
  async checkUsageLimit(userId: string, resource: keyof TierLimits): Promise<boolean> {
    const subscription = await this.getCurrentSubscription(userId);
    const usage = await this.getUsage(userId);

    // Map the resource to the actual usage field
    const usageField = this.mapResourceToUsageField(resource);
    const currentUsage = (usage as UsageTracking)[usageField as keyof UsageTracking] || 0;

    return this.featureAccessService.hasExceededLimit(
      subscription.tier,
      resource,
      currentUsage as number,
      [],
    );
  }

  /**
   * Increment usage for a resource
   */
  async incrementUsage(userId: string, resource: string, amount: number = 1): Promise<void> {
    const currentPeriod = this.getCurrentPeriod();

    let usage = await this.usageTrackingRepository.findOne({
      where: { userId, period: currentPeriod },
    });

    if (!usage) {
      usage = this.usageTrackingRepository.create({
        userId,
        period: currentPeriod,
      });
    }

    const resourceKey = `${resource}Count` as keyof UsageTracking;
    if (typeof usage[resourceKey] === 'number') {
      (usage as any)[resourceKey] = (usage[resourceKey] as number) + amount;
    }

    await this.usageTrackingRepository.save(usage);
  }

  /**
   * Decrement usage for a resource
   */
  async decrementUsage(userId: string, resource: string, amount: number = 1): Promise<void> {
    const currentPeriod = this.getCurrentPeriod();

    const usage = await this.usageTrackingRepository.findOne({
      where: { userId, period: currentPeriod },
    });

    if (usage) {
      const resourceKey = `${resource}Count` as keyof UsageTracking;
      if (typeof usage[resourceKey] === 'number') {
        (usage as any)[resourceKey] = Math.max(0, (usage[resourceKey] as number) - amount);
        await this.usageTrackingRepository.save(usage);
      }
    }
  }

  /**
   * Get specific invoice by ID
   */
  async getInvoice(userId: string, invoiceId: string): Promise<Invoice> {
    const invoice = await this.invoiceRepository.findOne({
      where: { id: invoiceId },
      relations: ['user', 'subscription'],
    });

    if (!invoice) {
      throw new NotFoundException('Invoice not found');
    }

    // Verify ownership
    if (invoice.userId !== userId) {
      throw new ForbiddenException('You do not have access to this invoice');
    }

    return invoice;
  }

  /**
   * Get all invoices for a user
   */
  async getUserInvoices(userId: string, limit: number = 50): Promise<Invoice[]> {
    return this.invoiceRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Create default FREE subscription for new users
   */
  private async createDefaultSubscription(userId: string): Promise<Subscription> {
    const subscription = this.subscriptionRepository.create({
      userId,
      tier: SubscriptionTier.FREE,
      status: SubscriptionStatus.ACTIVE,
    });

    return this.subscriptionRepository.save(subscription);
  }

  /**
   * Get current period identifier (YYYY-MM format)
   */
  private getCurrentPeriod(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }
}
