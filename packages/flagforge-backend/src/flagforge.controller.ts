import { Controller, Get, Post, Param, Body, Req } from '@nestjs/common';
import { FlagForgeService } from './flagforge.service';

@Controller('api/flags')
export class FlagForgeController {
  constructor(private readonly flagService: FlagForgeService) {}

  @Get()
  async getFlags(@Req() req: any): Promise<Record<string, boolean>> {
    const userId = req.user?.id;
    if (!userId) {
      return {};
    }
    return this.flagService.getFlagsForUser(userId);
  }

  @Get('enabled')
  async getEnabledFlags(@Req() req: any): Promise<string[]> {
    const userId = req.user?.id;
    if (!userId) {
      return [];
    }
    return this.flagService.getEnabledFlagsForUser(userId);
  }

  @Get('check/:featureKey')
  async checkFeature(
    @Req() req: any,
    @Param('featureKey') featureKey: string,
  ): Promise<{ featureKey: string; enabled: boolean }> {
    const userId = req.user?.id;
    const enabled = userId ? await this.flagService.hasFeature(userId, featureKey) : false;
    return { featureKey, enabled };
  }

  @Post('check')
  async batchCheckFeatures(
    @Req() req: any,
    @Body() body: { featureKeys: string[] },
  ): Promise<{ results: Record<string, boolean> }> {
    const userId = req.user?.id;
    if (!userId) {
      return { results: {} };
    }

    const results: Record<string, boolean> = {};
    for (const key of body.featureKeys) {
      results[key] = await this.flagService.hasFeature(userId, key);
    }
    return { results };
  }

  @Post('refresh-cache')
  async refreshCache(): Promise<{ message: string }> {
    await this.flagService.refreshCache();
    return { message: 'Feature flag cache refreshed' };
  }
}
