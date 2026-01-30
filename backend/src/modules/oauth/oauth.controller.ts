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
    @Query('error') oauthError?: string,
    @Query('error_description') errorDescription?: string,
  ) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';

    try {
      // Check for OAuth errors from provider
      if (oauthError) {
        this.logger.warn('OAuth provider returned error', {
          provider,
          error: oauthError,
          description: errorDescription,
        });
        return {
          url: `${frontendUrl}/settings/oauth?error=true&message=Authorization denied`,
        };
      }

      // Validate required parameters
      if (!code || !state) {
        this.logger.error('Missing required OAuth parameters', {
          hasCode: !!code,
          hasState: !!state,
        });
        return {
          url: `${frontendUrl}/settings/oauth?error=true&message=Invalid OAuth callback`,
        };
      }

      // Safely decode and validate state parameter
      let stateData: { userId: string; timestamp?: number };
      try {
        const decodedState = Buffer.from(state, 'base64').toString('utf-8');
        stateData = JSON.parse(decodedState);

        if (!stateData.userId) {
          throw new Error('State missing userId');
        }

        // Optional: Validate state timestamp to prevent replay attacks (if implemented)
        if (stateData.timestamp) {
          const stateAge = Date.now() - stateData.timestamp;
          const MAX_STATE_AGE = 10 * 60 * 1000; // 10 minutes

          if (stateAge > MAX_STATE_AGE) {
            throw new Error('State parameter expired');
          }
        }
      } catch (stateError) {
        this.logger.error('Invalid state parameter', {
          error: stateError.message,
          state: state.substring(0, 20) + '...', // Log truncated state for debugging
        });
        return {
          url: `${frontendUrl}/settings/oauth?error=true&message=Invalid request state`,
        };
      }

      const userId = stateData.userId;

      // Handle the callback
      await this.oauthService.handleCallback(userId, provider as OAuthProvider, code);

      // Redirect to frontend success page (no sensitive data in URL)
      return {
        url: `${frontendUrl}/settings/oauth?success=true&provider=${encodeURIComponent(provider)}`,
      };
    } catch (error) {
      this.logger.error('OAuth callback error', {
        provider,
        error: error.message,
        stack: error.stack,
      });

      // Redirect to frontend error page with generic message (no sensitive details)
      return {
        url: `${frontendUrl}/settings/oauth?error=true&message=Authentication failed`,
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
