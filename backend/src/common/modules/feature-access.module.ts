import { Module, Global } from '@nestjs/common';
import { FeatureAccessService } from '../services/feature-access.service';
import { UnifiedFeatureGuard } from '../guards/unified-feature.guard';

/**
 * Global module that provides centralized feature access service
 * Import this in AppModule to make it available everywhere
 */
@Global()
@Module({
  providers: [FeatureAccessService, UnifiedFeatureGuard],
  exports: [FeatureAccessService, UnifiedFeatureGuard],
})
export class FeatureAccessModule {}
