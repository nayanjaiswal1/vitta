import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import {
  OAuthConnection,
  OAuthProvider,
  User,
  EmailConnection,
  EmailProvider,
  EmailConnectionStatus,
} from '@database/entities';

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    @InjectRepository(OAuthConnection)
    private oauthConnectionRepository: Repository<OAuthConnection>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(EmailConnection)
    private emailConnectionRepository: Repository<EmailConnection>,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Get all OAuth connections for a user
   *
   * Excludes Splitwise: it shares this table for token storage but is a distinct financial
   * sync integration with its own controller/service and disconnect semantics (deactivate,
   * keep imported data, vs. this module's hard delete). Mixing it into this generic
   * social/email-login list would let a Splitwise row be disconnected or "synced" through
   * the wrong code path.
   */
  async getConnections(userId: string): Promise<OAuthConnection[]> {
    return this.oauthConnectionRepository.find({
      where: { userId, provider: Not(OAuthProvider.SPLITWISE) },
      order: { createdAt: 'DESC' },
      select: {
        id: true,
        provider: true,
        email: true,
        isActive: true,
        lastSyncedAt: true,
        createdAt: true,
      },
    });
  }

  /**
   * Get connection by ID
   */
  async getConnection(userId: string, connectionId: string): Promise<OAuthConnection> {
    const connection = await this.oauthConnectionRepository.findOne({
      where: { id: connectionId, userId, provider: Not(OAuthProvider.SPLITWISE) },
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
      connection.providerAccountId = providerUserInfo.id;
      connection.isActive = true;
      connection.lastSyncedAt = new Date();
    } else {
      // Create new connection
      connection = this.oauthConnectionRepository.create({
        userId,
        provider,
        email: providerUserInfo.email,
        providerAccountId: providerUserInfo.id,
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt: tokenData.expiresAt,
        lastSyncedAt: new Date(),
      });
    }

    await this.oauthConnectionRepository.save(connection);

    this.logger.log(
      `OAuth connection created/updated for user ${userId} with provider ${provider}`,
    );

    // Create/update EmailConnection if Gmail
    if (provider === OAuthProvider.GOOGLE) {
      await this.createOrUpdateEmailConnection(userId, connection);
    }

    return connection;
  }

  /**
   * Create or update EmailConnection from OAuth connection
   */
  private async createOrUpdateEmailConnection(
    userId: string,
    oauthConnection: OAuthConnection,
  ): Promise<void> {
    try {
      let emailConnection = await this.emailConnectionRepository.findOne({
        where: { userId, provider: EmailProvider.GMAIL },
      });

      if (emailConnection) {
        // Update existing
        emailConnection.accessToken = oauthConnection.accessToken;
        emailConnection.refreshToken = oauthConnection.refreshToken;
        emailConnection.tokenExpiresAt = oauthConnection.tokenExpiresAt;
        emailConnection.status = EmailConnectionStatus.CONNECTED;
        emailConnection.email = oauthConnection.email;
        emailConnection.errorMessage = null;
        this.logger.log(`Updated EmailConnection for user ${userId}`);
      } else {
        // Create new
        emailConnection = this.emailConnectionRepository.create({
          userId,
          email: oauthConnection.email,
          provider: EmailProvider.GMAIL,
          accessToken: oauthConnection.accessToken,
          refreshToken: oauthConnection.refreshToken,
          tokenExpiresAt: oauthConnection.tokenExpiresAt,
          status: EmailConnectionStatus.CONNECTED,
          preferences: {
            syncIntervalMinutes: 60,
            parseTransactions: true,
            parseOrders: true,
            notifyOnNewTransactions: true,
          },
        });
        this.logger.log(`Created EmailConnection for user ${userId}`);
      }

      await this.emailConnectionRepository.save(emailConnection);
    } catch (error) {
      this.logger.error(`Failed to create/update EmailConnection: ${error.message}`, error.stack);
      // Don't throw - OAuth connection should still succeed even if email connection fails
    }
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
  // Splitwise is deliberately excluded: it has its own connect/callback flow under
  // /splitwise (see SplitwiseModule) since its auth URL, token exchange and scopes don't
  // fit this generic per-provider-map shape.
  private static readonly SUPPORTED_PROVIDERS = [
    OAuthProvider.GOOGLE,
    OAuthProvider.MICROSOFT,
    OAuthProvider.GITHUB,
    OAuthProvider.APPLE,
  ];

  private validateProvider(provider: string): OAuthProvider {
    if (!OAuthService.SUPPORTED_PROVIDERS.includes(provider as OAuthProvider)) {
      throw new BadRequestException(`Invalid OAuth provider: ${provider}`);
    }
    return provider as OAuthProvider;
  }

  /**
   * Generate OAuth authorization URL
   */
  private generateAuthUrl(provider: OAuthProvider, userId: string): string {
    // Partial: Splitwise deliberately has no entry here (see SUPPORTED_PROVIDERS above) —
    // it's routed through its own module instead of this per-provider-map shape.
    const baseUrls: Partial<Record<OAuthProvider, string>> = {
      [OAuthProvider.GOOGLE]: 'https://accounts.google.com/o/oauth2/v2/auth',
      [OAuthProvider.MICROSOFT]: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
      [OAuthProvider.GITHUB]: 'https://github.com/login/oauth/authorize',
      [OAuthProvider.APPLE]: 'https://appleid.apple.com/auth/authorize',
    };

    const clientIds: Partial<Record<OAuthProvider, string>> = {
      [OAuthProvider.GOOGLE]: this.configService.get('GOOGLE_CLIENT_ID', ''),
      [OAuthProvider.MICROSOFT]: this.configService.get('MICROSOFT_CLIENT_ID', ''),
      [OAuthProvider.GITHUB]: this.configService.get('GITHUB_CLIENT_ID', ''),
      [OAuthProvider.APPLE]: this.configService.get('APPLE_CLIENT_ID', ''),
    };

    const scopes: Partial<Record<OAuthProvider, string>> = {
      [OAuthProvider.GOOGLE]: 'openid email profile https://www.googleapis.com/auth/gmail.readonly',
      [OAuthProvider.MICROSOFT]: 'openid email profile Mail.Read',
      [OAuthProvider.GITHUB]: 'read:user user:email',
      [OAuthProvider.APPLE]: 'name email',
    };

    const redirectUri = `${this.getBackendApiBaseUrl()}/oauth/callback/${provider}`;

    const params = new URLSearchParams({
      client_id: clientIds[provider],
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: scopes[provider],
      state: Buffer.from(JSON.stringify({ userId })).toString('base64'),
    });

    if (provider === OAuthProvider.GOOGLE) {
      // Without these, Google only issues a refresh_token on a user's very first-ever
      // consent for this client — every later (re)connect gets access-token-only, which
      // silently stops working once it expires in ~1hr with no way to refresh. access_type
      // requests one; prompt=consent forces Google to reissue it even on a repeat consent.
      params.set('access_type', 'offline');
      params.set('prompt', 'consent');
    }

    return `${baseUrls[provider]}?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  private async exchangeCodeForTokens(
    provider: OAuthProvider,
    code: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    const redirectUri = `${this.getBackendApiBaseUrl()}/oauth/callback/${provider}`;

    switch (provider) {
      case OAuthProvider.GOOGLE:
        return this.exchangeGoogleToken(code, redirectUri);
      case OAuthProvider.MICROSOFT:
        return this.exchangeMicrosoftToken(code, redirectUri);
      case OAuthProvider.GITHUB:
        return this.exchangeGithubToken(code, redirectUri);
      default:
        throw new BadRequestException(`Unsupported provider: ${provider}`);
    }
  }

  private getBackendApiBaseUrl(): string {
    const backendUrl = this.configService.get<string>('BACKEND_URL', 'http://localhost:3000');
    const apiPrefix = this.configService.get<string>('API_PREFIX', 'api').replace(/^\/+|\/+$/g, '');
    const normalizedBase = backendUrl.replace(/\/+$/g, '');
    return normalizedBase.endsWith(`/${apiPrefix}`)
      ? normalizedBase
      : `${normalizedBase}/${apiPrefix}`;
  }

  private async exchangeGoogleToken(
    code: string,
    redirectUri: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    // Validate configuration
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');

    if (!clientId || !clientSecret) {
      this.logger.error('Google OAuth configuration is missing', {
        hasClientId: !!clientId,
        hasClientSecret: !!clientSecret,
      });
      throw new InternalServerErrorException('Google OAuth is not properly configured');
    }

    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        this.logger.error('Google token exchange failed', {
          status: response.status,
          error: errorData,
        });
        throw new BadRequestException(
          errorData.error_description || 'Failed to exchange Google authorization code',
        );
      }

      const data = await response.json();

      if (!data.access_token) {
        this.logger.error('Google token exchange returned no access token', { data });
        throw new BadRequestException('Invalid response from Google OAuth');
      }

      // Handle missing refresh token (can happen on subsequent auths)
      if (!data.refresh_token) {
        this.logger.warn('Google did not return a refresh token. User may need to re-authorize.');
      }

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || null,
        expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      };
    } catch (error) {
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }

      this.logger.error('Google token exchange failed with unexpected error', {
        error: error.message,
        stack: error.stack,
      });
      throw new BadRequestException('Failed to exchange Google authorization code');
    }
  }

  private async exchangeMicrosoftToken(
    code: string,
    redirectUri: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    try {
      const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          code,
          client_id: this.configService.get('MICROSOFT_CLIENT_ID', ''),
          client_secret: this.configService.get('MICROSOFT_CLIENT_SECRET', ''),
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }).toString(),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Microsoft token exchange failed: ${error}`);
      }

      const data = await response.json();

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: new Date(Date.now() + data.expires_in * 1000),
      };
    } catch (error) {
      this.logger.error('Microsoft token exchange failed:', error);
      throw new BadRequestException('Failed to exchange Microsoft authorization code');
    }
  }

  private async exchangeGithubToken(
    code: string,
    redirectUri: string,
  ): Promise<{ accessToken: string; refreshToken: string; expiresAt: Date }> {
    try {
      const response = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          code,
          client_id: this.configService.get('GITHUB_CLIENT_ID', ''),
          client_secret: this.configService.get('GITHUB_CLIENT_SECRET', ''),
          redirect_uri: redirectUri,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`GitHub token exchange failed: ${error}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(`GitHub token exchange error: ${data.error_description}`);
      }

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token || '',
        expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000), // GitHub tokens don't expire
      };
    } catch (error) {
      this.logger.error('GitHub token exchange failed:', error);
      throw new BadRequestException('Failed to exchange GitHub authorization code');
    }
  }

  /**
   * Get user info from OAuth provider
   */
  private async getProviderUserInfo(
    provider: OAuthProvider,
    accessToken: string,
  ): Promise<{ id: string; email: string }> {
    switch (provider) {
      case OAuthProvider.GOOGLE:
        return this.getGoogleUserInfo(accessToken);
      case OAuthProvider.MICROSOFT:
        return this.getMicrosoftUserInfo(accessToken);
      case OAuthProvider.GITHUB:
        return this.getGithubUserInfo(accessToken);
      default:
        throw new BadRequestException(`Unsupported provider: ${provider}`);
    }
  }

  private async getGoogleUserInfo(accessToken: string): Promise<{ id: string; email: string }> {
    try {
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Google user info');
      }

      const data = await response.json();

      return {
        id: data.id,
        email: data.email,
      };
    } catch (error) {
      this.logger.error('Failed to fetch Google user info:', error);
      throw new BadRequestException('Failed to fetch user information from Google');
    }
  }

  private async getMicrosoftUserInfo(accessToken: string): Promise<{ id: string; email: string }> {
    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Microsoft user info');
      }

      const data = await response.json();

      return {
        id: data.id,
        email: data.userPrincipalName || data.mail,
      };
    } catch (error) {
      this.logger.error('Failed to fetch Microsoft user info:', error);
      throw new BadRequestException('Failed to fetch user information from Microsoft');
    }
  }

  private async getGithubUserInfo(accessToken: string): Promise<{ id: string; email: string }> {
    try {
      const [userResponse, emailsResponse] = await Promise.all([
        fetch('https://api.github.com/user', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }),
        fetch('https://api.github.com/user/emails', {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }),
      ]);

      if (!userResponse.ok || !emailsResponse.ok) {
        throw new Error('Failed to fetch GitHub user info');
      }

      const userData = await userResponse.json();
      const emailsData = await emailsResponse.json();

      // Get primary email
      const primaryEmail =
        emailsData.find((e: { primary: boolean }) => e.primary)?.email || emailsData[0]?.email;

      return {
        id: userData.id.toString(),
        email: primaryEmail || userData.email,
      };
    } catch (error) {
      this.logger.error('Failed to fetch GitHub user info:', error);
      throw new BadRequestException('Failed to fetch user information from GitHub');
    }
  }

  /**
   * Refresh OAuth token
   */
  private async refreshToken(
    provider: OAuthProvider,
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken?: string; expiresAt: Date }> {
    switch (provider) {
      case OAuthProvider.GOOGLE:
        return this.refreshGoogleToken(refreshToken);
      case OAuthProvider.MICROSOFT:
        return this.refreshMicrosoftToken(refreshToken);
      case OAuthProvider.GITHUB:
        // GitHub tokens don't expire, return placeholder
        return {
          accessToken: refreshToken,
          expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
        };
      default:
        throw new BadRequestException(`Unsupported provider: ${provider}`);
    }
  }

  private async refreshGoogleToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken?: string; expiresAt: Date }> {
    try {
      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.configService.get('GOOGLE_CLIENT_ID', ''),
          client_secret: this.configService.get('GOOGLE_CLIENT_SECRET', ''),
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }).toString(),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Google token refresh failed: ${error}`);
      }

      const data = await response.json();

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: new Date(Date.now() + data.expires_in * 1000),
      };
    } catch (error) {
      this.logger.error('Google token refresh failed:', error);
      throw new BadRequestException('Failed to refresh Google access token');
    }
  }

  private async refreshMicrosoftToken(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken?: string; expiresAt: Date }> {
    try {
      const response = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: this.configService.get('MICROSOFT_CLIENT_ID', ''),
          client_secret: this.configService.get('MICROSOFT_CLIENT_SECRET', ''),
          refresh_token: refreshToken,
          grant_type: 'refresh_token',
        }).toString(),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Microsoft token refresh failed: ${error}`);
      }

      const data = await response.json();

      return {
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        expiresAt: new Date(Date.now() + data.expires_in * 1000),
      };
    } catch (error) {
      this.logger.error('Microsoft token refresh failed:', error);
      throw new BadRequestException('Failed to refresh Microsoft access token');
    }
  }

  /**
   * Perform data sync based on provider
   */
  private async performSync(connection: OAuthConnection): Promise<void> {
    try {
      switch (connection.provider) {
        case OAuthProvider.GOOGLE:
          await this.syncGoogleData(connection);
          break;
        case OAuthProvider.MICROSOFT:
          await this.syncMicrosoftData(connection);
          break;
        case OAuthProvider.GITHUB:
          await this.syncGithubData(connection);
          break;
        default:
          this.logger.warn(`Sync not implemented for provider: ${connection.provider}`);
      }
    } catch (error) {
      this.logger.error(`Failed to sync data from ${connection.provider}:`, error);
      throw new BadRequestException(`Failed to sync data from ${connection.provider}`);
    }
  }

  private async syncGoogleData(connection: OAuthConnection): Promise<void> {
    try {
      // Fetch Gmail messages for financial transactions
      const response = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/messages?q=category:promotions OR category:updates&maxResults=50',
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error('Failed to fetch Gmail messages');
      }

      const data = await response.json();

      // Store sync metadata
      const metadata = {
        lastSyncedMessageCount: data.messages?.length || 0,
        syncedAt: new Date().toISOString(),
      };

      connection.metadata = metadata;

      this.logger.log(
        `Synced ${data.messages?.length || 0} Gmail messages for connection ${connection.id}`,
      );
    } catch (error) {
      this.logger.error('Failed to sync Google data:', error);
      throw error;
    }
  }

  private async syncMicrosoftData(connection: OAuthConnection): Promise<void> {
    try {
      // Fetch Outlook messages
      const response = await fetch(
        'https://graph.microsoft.com/v1.0/me/messages?$top=50&$filter=isRead eq false',
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
          },
        },
      );

      if (!response.ok) {
        throw new Error('Failed to fetch Outlook messages');
      }

      const data = await response.json();

      // Store sync metadata
      const metadata = {
        lastSyncedMessageCount: data.value?.length || 0,
        syncedAt: new Date().toISOString(),
      };

      connection.metadata = metadata;

      this.logger.log(
        `Synced ${data.value?.length || 0} Outlook messages for connection ${connection.id}`,
      );
    } catch (error) {
      this.logger.error('Failed to sync Microsoft data:', error);
      throw error;
    }
  }

  private async syncGithubData(connection: OAuthConnection): Promise<void> {
    try {
      // Fetch user repositories (as an example)
      const response = await fetch('https://api.github.com/user/repos?per_page=50&sort=updated', {
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch GitHub repositories');
      }

      const data = await response.json();

      // Store sync metadata
      const metadata = {
        lastSyncedRepoCount: data.length || 0,
        syncedAt: new Date().toISOString(),
      };

      connection.metadata = metadata;

      this.logger.log(
        `Synced ${data.length || 0} GitHub repositories for connection ${connection.id}`,
      );
    } catch (error) {
      this.logger.error('Failed to sync GitHub data:', error);
      throw error;
    }
  }
}
