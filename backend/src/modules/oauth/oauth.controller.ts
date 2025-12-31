import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Request,
  UseGuards,
  Redirect,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { OAuthService } from './oauth.service';
import { OAuthProvider } from '@database/entities/oauth-connection.entity';

@ApiTags('OAuth')
@Controller('oauth')
export class OAuthController {
  private readonly logger = new Logger(OAuthController.name);

  constructor(private readonly oauthService: OAuthService) {}

  /**
   * GET /oauth/connections
   * Get all OAuth connections for the authenticated user
   */
  @Get('connections')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get OAuth connections' })
  @ApiResponse({ status: 200, description: 'Returns list of OAuth connections' })
  async getConnections(@Request() req: any) {
    const userId = req.user?.id || req.user?.userId;
    return this.oauthService.getConnections(userId);
  }

  /**
   * POST /oauth/connect/:provider
   * Initiate OAuth connection flow
   */
  @Post('connect/:provider')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate OAuth connection' })
  @ApiResponse({ status: 200, description: 'Returns OAuth authorization URL' })
  async connect(@Request() req: any, @Param('provider') provider: string) {
    const userId = req.user?.id || req.user?.userId;
    return this.oauthService.initiateConnection(userId, provider);
  }

  /**
   * GET /oauth/callback/:provider
   * Handle OAuth callback
   */
  @Get('callback/:provider')
  @Redirect()
  @ApiOperation({ summary: 'OAuth callback handler' })
  async callback(
    @Param('provider') provider: string,
    @Query('code') code: string,
    @Query('state') state: string,
  ) {
    try {
      // Decode state to get userId
      const stateData = JSON.parse(Buffer.from(state, 'base64').toString());
      const userId = stateData.userId;

      // Handle the callback
      await this.oauthService.handleCallback(userId, provider as OAuthProvider, code);

      // Redirect to frontend success page
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
      return {
        url: `${frontendUrl}/settings/oauth?success=true&provider=${provider}`,
      };
    } catch (error) {
      this.logger.error(`OAuth callback error: ${error.message}`);

      // Redirect to frontend error page
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
      return {
        url: `${frontendUrl}/settings/oauth?error=true&message=${encodeURIComponent(error.message)}`,
      };
    }
  }

  /**
   * DELETE /oauth/connections/:id
   * Disconnect OAuth connection
   */
  @Delete('connections/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disconnect OAuth connection' })
  @ApiResponse({ status: 200, description: 'Connection disconnected successfully' })
  async disconnect(@Request() req: any, @Param('id') connectionId: string) {
    const userId = req.user?.id || req.user?.userId;
    await this.oauthService.disconnect(userId, connectionId);
    return { message: 'Connection disconnected successfully' };
  }

  /**
   * POST /oauth/connections/:id/sync
   * Sync OAuth connection
   */
  @Post('connections/:id/sync')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Sync OAuth connection' })
  @ApiResponse({ status: 200, description: 'Connection synced successfully' })
  async sync(@Request() req: any, @Param('id') connectionId: string) {
    const userId = req.user?.id || req.user?.userId;
    await this.oauthService.syncConnection(userId, connectionId);
    return { message: 'Connection synced successfully' };
  }
}
