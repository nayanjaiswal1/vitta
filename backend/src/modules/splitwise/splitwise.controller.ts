import { Body, Controller, Delete, Get, Post, Query, Redirect, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InjectQueue } from '@nestjs/bull';
import { Queue } from 'bull';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { Public } from '@common/decorators/public.decorator';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { SplitwiseService } from './splitwise.service';
import { SplitwiseCallbackDto } from './dto/splitwise-callback.dto';
import { SplitwiseConnectKeyDto } from './dto/splitwise-connect-key.dto';
import { SplitwiseSyncJobData } from './processors/splitwise-sync.processor';

@ApiTags('Splitwise')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('splitwise')
export class SplitwiseController {
  constructor(
    private readonly splitwiseService: SplitwiseService,
    @InjectQueue('splitwise') private readonly queue: Queue<SplitwiseSyncJobData>,
  ) {}

  @Get('connect')
  @BlockDemo()
  @ApiOperation({ summary: 'Get the Splitwise OAuth authorization URL' })
  connect(@CurrentUser('id') userId: string) {
    return this.splitwiseService.getConnectUrl(userId);
  }

  /**
   * Public: Splitwise redirects the browser here directly (no Authorization header), so the
   * user is identified from the signed `state` alone, not a JWT. The frontend's own
   * /splitwise/callback page (which does have the user's session) normally handles the
   * redirect instead and calls POST below — this GET variant exists so a redirect_uri
   * pointed straight at the backend also works.
   */
  @Public()
  @Get('callback')
  @Redirect()
  @ApiOperation({ summary: 'Splitwise OAuth callback (direct browser redirect)' })
  async callbackGet(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
  ) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    if (error || !code || !state) {
      return { url: `${frontendUrl}/settings?tab=integrations&splitwise=error` };
    }
    try {
      await this.splitwiseService.handleCallback(code, state);
      return { url: `${frontendUrl}/settings?tab=integrations&splitwise=connected` };
    } catch {
      return { url: `${frontendUrl}/settings?tab=integrations&splitwise=error` };
    }
  }

  @Post('callback')
  @BlockDemo()
  @ApiOperation({ summary: 'Splitwise OAuth callback (from the authenticated SPA page)' })
  callbackPost(@CurrentUser('id') userId: string, @Body() dto: SplitwiseCallbackDto) {
    return this.splitwiseService.handleCallback(dto.code, dto.state, userId);
  }

  /**
   * Alternate to the OAuth flow above: some Splitwise apps only provide a Consumer Key/Secret
   * plus a personal API key, with no redirect_uri configurable at all. This validates the key
   * against Splitwise directly (get_current_user) and stores it in the same OAuthConnection
   * row the OAuth flow would — the sync path doesn't distinguish between the two.
   */
  @Post('connect-key')
  @BlockDemo()
  @ApiOperation({ summary: 'Connect Splitwise using a personal API key instead of OAuth' })
  connectWithApiKey(@CurrentUser('id') userId: string, @Body() dto: SplitwiseConnectKeyDto) {
    return this.splitwiseService.connectWithApiKey(userId, dto.apiKey);
  }

  @Get('status')
  @ApiOperation({ summary: 'Get Splitwise connection status' })
  status(@CurrentUser('id') userId: string) {
    return this.splitwiseService.getStatus(userId);
  }

  @Delete()
  @BlockDemo()
  @ApiOperation({
    summary: 'Disconnect Splitwise (deactivates the connection, keeps imported data)',
  })
  async disconnect(@CurrentUser('id') userId: string) {
    await this.splitwiseService.disconnect(userId);
    return { message: 'Splitwise disconnected' };
  }

  @Post('sync')
  @BlockDemo()
  @ApiOperation({ summary: 'Enqueue a Splitwise sync for the current user' })
  async sync(@CurrentUser('id') userId: string) {
    const job = await this.queue.add('sync-user', { userId });
    return { queued: true, jobId: job.id };
  }
}
