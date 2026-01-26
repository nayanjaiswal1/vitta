import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SubscriptionsController } from './subscriptions.controller';
import { SubscriptionsService } from './subscriptions.service';
import { AddonsService } from './addons.service';
import { Subscription } from '../../database/entities/subscription.entity';
import { UsageTracking } from '../../database/entities/usage-tracking.entity';
import { Invoice } from '../../database/entities/invoice.entity';
import { Addon } from '../../database/entities/addon.entity';
import { AddonCatalog } from '../../database/entities/addon-catalog.entity';
import { User } from '../../database/entities/user.entity';
import { PromoCode } from '../../database/entities/promo-code.entity';
import { PromoCodeUsage } from '../../database/entities/promo-code-usage.entity';
import { PromoCodeService } from './promo-code.service';
import { PaymentsModule } from '../payments/payments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Subscription,
      UsageTracking,
      Invoice,
      Addon,
      AddonCatalog,
      User,
      PromoCode,
      PromoCodeUsage,
    ]),
    PaymentsModule,
  ],
  controllers: [SubscriptionsController],
  providers: [SubscriptionsService, AddonsService, PromoCodeService],
  exports: [SubscriptionsService, AddonsService, PromoCodeService],
})
export class SubscriptionsModule {}
