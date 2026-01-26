import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { RolesGuard } from '@common/guards/roles.guard';
import { Roles } from '@common/decorators/roles.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { UserRole, SubscriptionTier } from '@database/entities';
import { DynamicFeatureAccessService } from '@common/services/dynamic-feature-access.service';
import {
  CreateFeatureFlagDto,
  UpdateFeatureFlagDto,
  SetUserOverrideDto,
  BatchUserOverrideDto,
} from './dto/feature-flag.dto';

/**
 * Admin endpoints for managing feature flags dynamically
 */
@ApiTags('Admin - Feature Flags')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/feature-flags')
export class FeatureFlagsAdminController {
  constructor(
    private readonly featureService: DynamicFeatureAccessService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all feature flags' })
  @ApiResponse({ status: 200, description: 'Returns all feature flags' })
  async getAllFeatures() {
    return this.featureService.getAllFeatures();
  }

  @Get('stats')
  @ApiOperation({ summary: 'Get feature flag statistics' })
  @ApiResponse({ status: 200, description: 'Returns feature statistics' })
  async getFeatureStats() {
    return this.featureService.getFeatureStats();
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all feature categories' })
  @ApiResponse({ status: 200, description: 'Returns list of categories' })
  async getCategories() {
    return this.featureService.getCategories();
  }

  @Get('category/:category')
  @ApiOperation({ summary: 'Get features by category' })
  @ApiResponse({ status: 200, description: 'Returns features in category' })
  async getFeaturesByCategory(@Param('category') category: string) {
    return this.featureService.getFeaturesByCategory(category);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new feature flag' })
  @ApiResponse({ status: 201, description: 'Feature flag created' })
  async createFeature(@Body() createDto: CreateFeatureFlagDto) {
    return this.featureService.createFeature(createDto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a feature flag' })
  @ApiResponse({ status: 200, description: 'Feature flag updated' })
  async updateFeature(
    @Param('id') id: string,
    @Body() updateDto: UpdateFeatureFlagDto,
  ) {
    return this.featureService.updateFeature(id, updateDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a feature flag' })
  @ApiResponse({ status: 200, description: 'Feature flag deleted' })
  async deleteFeature(@Param('id') id: string) {
    await this.featureService.deleteFeature(id);
    return { message: 'Feature flag deleted successfully' };
  }

  @Post('refresh-cache')
  @ApiOperation({ summary: 'Manually refresh feature cache' })
  @ApiResponse({ status: 200, description: 'Cache refreshed' })
  async refreshCache() {
    await this.featureService.refreshCache();
    return { message: 'Feature cache refreshed' };
  }

  // User Override Endpoints

  @Get('user/:userId/overrides')
  @ApiOperation({ summary: 'Get all feature overrides for a user' })
  @ApiResponse({ status: 200, description: 'Returns user overrides' })
  async getUserOverrides(@Param('userId') userId: string) {
    return this.featureService.getUserOverrides(userId);
  }

  @Get('user/:userId/features')
  @ApiOperation({ summary: 'Get all features available to a user' })
  @ApiResponse({ status: 200, description: 'Returns user features' })
  async getUserFeatures(@Param('userId') userId: string) {
    return this.featureService.getUserFeatures(userId);
  }

  @Post('user/:userId/override')
  @ApiOperation({ summary: 'Set a feature override for a user' })
  @ApiResponse({ status: 201, description: 'Override created' })
  async setUserOverride(
    @CurrentUser('id') adminId: string,
    @Param('userId') userId: string,
    @Body() overrideDto: SetUserOverrideDto,
  ) {
    return this.featureService.setUserOverride(
      userId,
      overrideDto.featureKey,
      overrideDto.isEnabled,
      adminId,
      overrideDto.reason,
      overrideDto.expiresAt,
    );
  }

  @Post('user/:userId/batch-override')
  @ApiOperation({ summary: 'Batch update feature overrides for a user' })
  @ApiResponse({ status: 200, description: 'Overrides updated' })
  async batchSetUserOverrides(
    @CurrentUser('id') adminId: string,
    @Param('userId') userId: string,
    @Body() batchDto: BatchUserOverrideDto,
  ) {
    await this.featureService.batchSetUserOverrides(
      userId,
      batchDto.overrides,
      adminId,
      batchDto.reason,
    );
    return { message: 'Overrides updated successfully' };
  }

  @Delete('user/:userId/override/:featureKey')
  @ApiOperation({ summary: 'Remove a feature override for a user' })
  @ApiResponse({ status: 200, description: 'Override removed' })
  async removeUserOverride(
    @Param('userId') userId: string,
    @Param('featureKey') featureKey: string,
  ) {
    await this.featureService.removeUserOverride(userId, featureKey);
    return { message: 'Override removed successfully' };
  }

  @Post('user/:userId/clear-cache')
  @ApiOperation({ summary: 'Clear feature cache for a user' })
  @ApiResponse({ status: 200, description: 'Cache cleared' })
  async clearUserCache(@Param('userId') userId: string) {
    this.featureService.clearUserCache(userId);
    return { message: 'User cache cleared' };
  }

  // Feature Access Check Endpoints

  @Get('check/:userId/:featureKey')
  @ApiOperation({ summary: 'Check if user has access to a feature' })
  @ApiResponse({ status: 200, description: 'Returns access status' })
  async checkFeatureAccess(
    @Param('userId') userId: string,
    @Param('featureKey') featureKey: string,
  ) {
    const hasAccess = await this.featureService.hasFeature(
      userId,
      featureKey,
    );
    return { userId, featureKey, hasAccess };
  }

  @Post('check/:userId/batch')
  @ApiOperation({ summary: 'Check multiple features for a user' })
  @ApiResponse({ status: 200, description: 'Returns access status for all' })
  async batchCheckFeatureAccess(
    @Param('userId') userId: string,
    @Body() body: { featureKeys: string[] },
  ) {
    const results = await this.featureService.hasFeatures(
      userId,
      body.featureKeys,
    );
    return { userId, results };
  }
}
