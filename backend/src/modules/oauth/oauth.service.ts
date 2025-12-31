import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { OAuthConnection, OAuthProvider } from '@database/entities/oauth-connection.entity';
import { User } from '@database/entities/user.entity';

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    @InjectRepository(OAuthConnection)
    private oauthConnectionRepository: Repository<OAuthConnection>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get all OAuth connections for a user
   */
  async getConnections(userId: string): Promise<OAuthConnection[]> {
    return this.oauthConnectionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      select: ['id', 'provider', 'email', 'isActive', 'lastSyncedAt', 'createdAt'],
    });
  }

  /**
   * Get connection by ID
   */
  async getConnection(userId: string, connectionId: string): Promise<OAuthConnection> {
    const connection = await this.oauthConnectionRepository.findOne({
      where: { id: connectionId, userId },
    });

    if (!connection) {
      throw new NotFoundException('OAuth connection not found');
    }

    return connection;
  }

  /**
   * Initialize OAuth flow and return authorization URL
   */
  async initiateConnection(userId: string, provider: string): Promise<{ url: string }> {
    const providerEnum = this.validateProvider(provider);

    // Generate OAuth URL based on provider
    const authUrl = this.generateAuthUrl(providerEnum, userId);

    this.logger.log(`Initiated OAuth connection for user ${userId} with provider ${provider}`);

    return { url: authUrl };
  }

  /**
   * Handle OAuth callback and create connection
   */
  async handleCallback(
    userId: string,
    provider: OAuthProvider,
    code: string,
  ): Promise<OAuthConnection> {
    // Exchange code for tokens (implementation depends on provider)
    const tokenData = await this.exchangeCodeForTokens(provider, code);

    // Get user info from provider
    const providerUserInfo = await this.getProviderUserInfo(provider, tokenData.accessToken);

    // Check if connection already exists
    let connection = await this.oauthConnectionRepository.findOne({
      where: { userId, provider },
    });

    if (connection) {
      // Update existing connection
      connection.accessToken = tokenData.accessToken;
      connection.refreshToken = tokenData.refreshToken;
      connection.tokenExpiresAt = tokenData.expiresAt;
      connection.email = providerUserInfo.email;
      connection.providerId = providerUserInfo.id;
      connection.isActive = true;
      connection.lastSyncedAt = new Date();
    } else {
      // Create new connection
      connection = this.oauthConnectionRepository.create({
        userId,
        provider,
        email: providerUserInfo.email,
        providerId: providerUserInfo.id,
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt: tokenData.expiresAt,
        isActive: true,
        lastSyncedAt: new Date(),
      });
    }

    await this.oauthConnectionRepository.save(connection);

    this.logger.log(`OAuth connection created/updated for user ${userId} with provider ${provider}`);

    return connection;
  }

  /**
   * Disconnect OAuth connection
   */
  async disconnect(userId: string, connectionId: string): Promise<void> {
    const connection = await this.getConnection(userId, connectionId);

    await this.oauthConnectionRepository.remove(connection);

    this.logger.log(`OAuth connection ${connectionId} disconnected for user ${userId}`);
  }

  /**
   * Sync data from OAuth provider
   */
  async syncConnection(userId: string, connectionId: string): Promise<void> {
    const connection = await this.getConnection(userId, connectionId);

    if (!connection.isActive) {
      throw new BadRequestException('Connection is not active');
    }

    // Refresh token if needed
    if (this.isTokenExpired(connection.tokenExpiresAt)) {
      await this.refreshAccessToken(connection);
    }

    // Trigger sync based on provider
    await this.performSync(connection);

    // Update last synced timestamp
    connection.lastSyncedAt = new Date();
    await this.oauthConnectionRepository.save(connection);

    this.logger.log(`OAuth connection ${connectionId} synced for user ${userId}`);
  }

  /**
   * Refresh access token
   */
  private async refreshAccessToken(connection: OAuthConnection): Promise<void> {
    if (!connection.refreshToken) {
      throw new BadRequestException('No refresh token available');
    }

    const tokenData = await this.refreshToken(connection.provider, connection.refreshToken);

    connection.accessToken = tokenData.accessToken;
    if (tokenData.refreshToken) {
      connection.refreshToken = tokenData.refreshToken;
    }
    connection.tokenExpiresAt = tokenData.expiresAt;

    await this.oauthConnectionRepository.save(connection);

    this.logger.log(`Access token refreshed for connection ${connection.id}`);
  }

  /**
   * Check if token is expired
   */
  private isTokenExpired(expiresAt?: Date): boolean {
    if (!expiresAt) return false;
    return new Date() >= expiresAt;
  }

  /**
   * Validate provider
   */
  private validateProvider(provider: string): OAuthProvider {
    const validProviders = Object.values(OAuthProvider);
    if (!validProviders.includes(provider as OAuthProvider)) {
      throw new BadRequestException(`Invalid OAuth provider: ${provider}`);
    }
    return provider as OAuthProvider;
  }

  /**
   * Generate OAuth authorization URL
   */
  private generateAuthUrl(provider: OAuthProvider, userId: string): string {
    const baseUrls: Record<OAuthProvider, string> = {
      [OAuthProvider.GOOGLE]: 'https://accounts.google.com/o/oauth2/v2/auth',
      [OAuthProvider.MICROSOFT]: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      [OAuthProvider.GITHUB]: 'https://github.com/login/oauth/authorize',
    };

    const clientIds: Record<OAuthProvider, string> = {
      [OAuthProvider.GOOGLE]: this.configService.get('GOOGLE_CLIENT_ID', ''),
      [OAuthProvider.MICROSOFT]: this.configService.get('MICROSOFT_CLIENT_ID', ''),
      [OAuthProvider.GITHUB]: this.configService.get('GITHUB_CLIENT_ID', ''),
    };

    const scopes: Record<OAuthProvider, string> = {
      [OAuthProvider.GOOGLE]: 'openid email profile https://www.googleapis.com/auth/gmail.readonly',
      [OAuthProvider.MICROSOFT]: 'openid email profile Mail.Read',
      [OAuthProvider.GITHUB]: 'read:user user:email',
    };

    const redirectUri = `${this.configService.get('BACKEND_URL', 'http://localhost:3000')}/oauth/callback/${provider}`;

    const params = new URLSearchParams({
      client_id: clientIds[provider],
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scopes[provider],
      state: Buffer.from(JSON.stringify({ userId })).toString('base64'),
    });

    return `${baseUrls[provider]}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   * TODO: Implement actual OAuth token exchange for each provider
   */
  private async exchangeCodeForTokens(
    provider: OAuthProvider,
    code: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    // Placeholder implementation
    this.logger.warn(`OAuth token exchange not implemented for ${provider}`);

    return {
      accessToken: 'placeholder_access_token',
      refreshToken: 'placeholder_refresh_token',
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };
  }

  /**
   * Get user info from OAuth provider
   * TODO: Implement actual provider API calls
   */
  private async getProviderUserInfo(
    provider: OAuthProvider,
    accessToken: string,
  ): Promise<{ id: string; email: string }> {
    // Placeholder implementation
    this.logger.warn(`OAuth user info fetch not implemented for ${provider}`);

    return {
      id: 'placeholder_id',
      email: 'user@example.com',
    };
  }

  /**
   * Refresh OAuth token
   * TODO: Implement actual token refresh for each provider
   */
  private async refreshToken(
    provider: OAuthProvider,
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken?: string; expiresAt: Date }> {
    // Placeholder implementation
    this.logger.warn(`OAuth token refresh not implemented for ${provider}`);

    return {
      accessToken: 'new_access_token',
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };
  }

  /**
   * Perform data sync based on provider
   * TODO: Implement actual sync logic
   */
  private async performSync(connection: OAuthConnection): Promise<void> {
    // Placeholder implementation
    this.logger.log(`Syncing data from ${connection.provider} for connection ${connection.id}`);
  }
}
