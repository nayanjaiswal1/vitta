import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Param,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Public } from '@common/decorators/public.decorator';
import { SubscriptionsService } from './subscriptions.service';
import { AddonsService, PurchaseAddonDto } from './addons.service';
import { PromoCodeService } from './promo-code.service';
import {
  UpgradeSubscriptionDto,
  CancelSubscriptionDto,
  ReactivateSubscriptionDto,
  UpdatePaymentMethodDto,
  ApplyPromoCodeDto,
} from './dto/subscription.dto';

@ApiTags('Subscriptions')
@ApiBearerAuth()
@Controller('subscriptions')
@UseGuards(JwtAuthGuard)
export class SubscriptionsController {
  constructor(
    private readonly subscriptionsService: SubscriptionsService,
    private readonly addonsService: AddonsService,
    private readonly promoCodeService: PromoCodeService,
  ) {}

  /**
   * GET /subscriptions/current
   * Get current user's subscription details
   */
  @Get('current')
  async getCurrentSubscription(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.getCurrentSubscription(userId);
  }

  /**
   * GET /subscriptions/usage
   * Get current usage statistics
   */
  @Get('usage')
  async getUsage(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.getUsage(userId);
  }

  /**
   * POST /subscriptions/upgrade
   * Upgrade to a higher tier
   */
  @Post('upgrade')
  async upgradeSubscription(@Request() req: any, @Body() upgradeDto: UpgradeSubscriptionDto) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.upgradeSubscription(userId, upgradeDto);
  }

  /**
   * POST /subscriptions/cancel
   * Cancel current subscription
   */
  @Post('cancel')
  @HttpCode(HttpStatus.OK)
  async cancelSubscription(@Request() req: any, @Body() cancelDto: CancelSubscriptionDto) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.cancelSubscription(userId, cancelDto);
  }

  /**
   * POST /subscriptions/reactivate
   * Reactivate canceled subscription
   */
  @Post('reactivate')
  async reactivateSubscription(
    @Request() req: any,
    @Body() reactivateDto: ReactivateSubscriptionDto,
  ) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.reactivateSubscription(userId, reactivateDto);
  }

  /**
   * GET /subscriptions/billing-history
   * Get billing history
   */
  @Get('billing-history')
  async getBillingHistory(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.getBillingHistory(userId);
  }

  /**
   * GET /subscriptions/invoices/:id
   * Get specific invoice details
   */
  @Get('invoices/:id')
  async getInvoice(@Request() req: any, @Param('id') invoiceId: string) {
    const userId = req.user?.id || req.user?.userId;
    return this.subscriptionsService.getInvoice(userId, invoiceId);
  }

  /**
   * PUT /subscriptions/payment-method
   * Update payment method
   */
  @Put('payment-method')
  async updatePaymentMethod(@Request() req: any, @Body() paymentDto: UpdatePaymentMethodDto) {
    const userId = req.user?.id || req.user?.userId;
    // TODO: Implement Stripe payment method update
    return { message: 'Payment method updated successfully' };
  }

  /**
   * POST /subscriptions/promo-code
   * Apply promo code
   */
  @Post('promo-code')
  async applyPromoCode(@Request() req: any, @Body() promoDto: ApplyPromoCodeDto) {
    const userId = req.user?.id || req.user?.userId;

    // Validate promo code
    const validation = await this.promoCodeService.validatePromoCode({
      code: promoDto.code,
      userId,
      amount: promoDto.amount || 0,
      subscriptionTier: promoDto.subscriptionTier,
    });

    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    // Apply promo code (record usage)
    const usage = await this.promoCodeService.applyPromoCode({
      code: promoDto.code,
      userId,
      amount: promoDto.amount || 0,
      subscriptionTier: promoDto.subscriptionTier,
    });

    return {
      success: true,
      message: 'Promo code applied successfully',
      discount: validation.discountAmount,
      finalAmount: validation.finalAmount,
      promoCode: {
        code: validation.promoCode.code,
        type: validation.promoCode.type,
        freeTrialDays: validation.promoCode.freeTrialDays,
      },
    };
  }

  /**
   * GET /subscriptions/plans
   * Get available subscription plans with pricing
   */
  @Public()
  @Get('plans')
  async getPlans() {
    return {
      plans: [
        {
          tier: 'free',
          name: 'Free',
          price: 0,
          billingCycle: null,
          features: ['100 transactions per month', '3 accounts', '2 budgets', 'Basic reports'],
        },
        {
          tier: 'basic',
          name: 'Basic',
          monthlyPrice: 9.99,
          yearlyPrice: 99.99,
          features: [
            '1,000 transactions per month',
            '10 accounts',
            '10 budgets',
            'Groups & sharing',
            'Advanced reports',
            'CSV import/export',
          ],
        },
        {
          tier: 'premium',
          name: 'Premium',
          monthlyPrice: 29.99,
          yearlyPrice: 299.99,
          features: [
            '10,000 transactions per month',
            '50 accounts',
            'Unlimited budgets',
            'Investments tracking',
            'Advanced analytics',
            'AI-powered insights',
            'Email integration',
            'Priority support',
          ],
        },
        {
          tier: 'enterprise',
          name: 'Enterprise',
          monthlyPrice: 99.99,
          yearlyPrice: 999.99,
          features: [
            'Unlimited everything',
            'AI assistant',
            'Predictive analytics',
            'API access',
            'SSO integration',
            'Dedicated account manager',
            'Custom onboarding',
            'Team permissions',
          ],
        },
      ],
    };
  }

  /**
   * GET /subscriptions/addons
   * Get available addons
   */
  @Public()
  @Get('addons')
  async getAvailableAddons() {
    return this.addonsService.getAvailableAddons();
  }

  /**
   * GET /subscriptions/my-addons
   * Get user's purchased addons
   */
  @Get('my-addons')
  async getUserAddons(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.addonsService.getUserAddons(userId);
  }

  /**
   * POST /subscriptions/addons/purchase
   * Purchase an addon
   */
  @Post('addons/purchase')
  async purchaseAddon(@Request() req: any, @Body() purchaseDto: PurchaseAddonDto) {
    const userId = req.user?.id || req.user?.userId;
    return this.addonsService.purchaseAddon(userId, purchaseDto);
  }

  /**
   * DELETE /subscriptions/addons/:id
   * Cancel an addon
   */
  @Delete('addons/:id')
  async cancelAddon(@Request() req: any, @Param('id') addonId: string) {
    const userId = req.user?.id || req.user?.userId;
    return this.addonsService.cancelAddon(userId, addonId);
  }
}
