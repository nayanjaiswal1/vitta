import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  FeatureFlag,
  TierFeatureAccess,
  UserFeatureOverride,
  User,
} from '@database/entities';
import { DynamicFeatureAccessService } from '../services/dynamic-feature-access.service';

/**
 * Global module for dynamic feature flag management
 * Available throughout the application
 */
@Global()
@Module({
  imports: [
    TypeOrmModule.forFeature([
      FeatureFlag,
      TierFeatureAccess,
      UserFeatureOverride,
      User,
    ]),
  ],
  providers: [DynamicFeatureAccessService],
  exports: [DynamicFeatureAccessService],
})
export class DynamicFeatureModule {}
