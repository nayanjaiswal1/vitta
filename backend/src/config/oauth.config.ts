import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface OAuthConfig {
  google: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    redirectUris: string[];
    enabled: boolean;
  };
  microsoft: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    enabled: boolean;
  };
  github: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
    enabled: boolean;
  };
}

@Injectable()
export class OAuthConfigService implements OnModuleInit {
  private readonly logger = new Logger(OAuthConfigService.name);
  private config: OAuthConfig;

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    this.validateAndLoadConfig();
  }

  private validateAndLoadConfig() {
    const backendUrl = this.configService.get<string>('BACKEND_URL', 'http://localhost:3000');
    const apiPrefix = this.configService.get<string>('API_PREFIX', 'api').replace(/^\/+|\/+$/g, '');
    const backendBase = backendUrl.replace(/\/+$/g, '');
    const backendApiBase = backendBase.endsWith(`/${apiPrefix}`)
      ? backendBase
      : `${backendBase}/${apiPrefix}`;

    // Google OAuth
    const googleClientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const googleClientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    const googleRedirectUri = this.configService.get<string>(
      'GOOGLE_REDIRECT_URI',
      `${backendApiBase}/auth/callback/google`,
    );
    const googleRedirectUris = this.configService
      .get<string>('GOOGLE_REDIRECT_URIS', googleRedirectUri)
      .split(',')
      .map((uri) => uri.trim())
      .filter((uri) => uri.length > 0);

    const googleEnabled = !!(googleClientId && googleClientSecret);

    if (!googleEnabled) {
      this.logger.warn(
        'Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable.',
      );
    } else {
      this.logger.log('Google OAuth is enabled');
    }

    // Microsoft OAuth
    const microsoftClientId = this.configService.get<string>('MICROSOFT_CLIENT_ID');
    const microsoftClientSecret = this.configService.get<string>('MICROSOFT_CLIENT_SECRET');
    const microsoftRedirectUri = this.configService.get<string>(
      'MICROSOFT_REDIRECT_URI',
      `${backendApiBase}/oauth/callback/microsoft`,
    );

    const microsoftEnabled = !!(microsoftClientId && microsoftClientSecret);

    if (!microsoftEnabled) {
      this.logger.warn(
        'Microsoft OAuth is not configured. Set MICROSOFT_CLIENT_ID and MICROSOFT_CLIENT_SECRET to enable.',
      );
    } else {
      this.logger.log('Microsoft OAuth is enabled');
    }

    // GitHub OAuth
    const githubClientId = this.configService.get<string>('GITHUB_CLIENT_ID');
    const githubClientSecret = this.configService.get<string>('GITHUB_CLIENT_SECRET');
    const githubRedirectUri = this.configService.get<string>(
      'GITHUB_REDIRECT_URI',
      `${backendApiBase}/oauth/callback/github`,
    );

    const githubEnabled = !!(githubClientId && githubClientSecret);

    if (!githubEnabled) {
      this.logger.warn(
        'GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET to enable.',
      );
    } else {
      this.logger.log('GitHub OAuth is enabled');
    }

    this.config = {
      google: {
        clientId: googleClientId || '',
        clientSecret: googleClientSecret || '',
        redirectUri: googleRedirectUri,
        redirectUris: googleRedirectUris,
        enabled: googleEnabled,
      },
      microsoft: {
        clientId: microsoftClientId || '',
        clientSecret: microsoftClientSecret || '',
        redirectUri: microsoftRedirectUri,
        enabled: microsoftEnabled,
      },
      github: {
        clientId: githubClientId || '',
        clientSecret: githubClientSecret || '',
        redirectUri: githubRedirectUri,
        enabled: githubEnabled,
      },
    };

    // Log configuration status
    const enabledProviders = Object.entries(this.config)
      .filter(([_, config]) => config.enabled)
      .map(([provider]) => provider);

    if (enabledProviders.length === 0) {
      this.logger.warn(
        '⚠️  No OAuth providers are configured. Users will only be able to use email/password authentication.',
      );
    } else {
      this.logger.log(`✓ Enabled OAuth providers: ${enabledProviders.join(', ')}`);
    }
  }

  getConfig(): OAuthConfig {
    return this.config;
  }

  isProviderEnabled(provider: 'google' | 'microsoft' | 'github'): boolean {
    return this.config[provider].enabled;
  }

  getProviderConfig(provider: 'google' | 'microsoft' | 'github') {
    return this.config[provider];
  }

  validateProvider(provider: 'google' | 'microsoft' | 'github'): void {
    if (!this.isProviderEnabled(provider)) {
      throw new Error(
        `${provider.charAt(0).toUpperCase() + provider.slice(1)} OAuth is not configured. ` +
          `Please set ${provider.toUpperCase()}_CLIENT_ID and ${provider.toUpperCase()}_CLIENT_SECRET environment variables.`,
      );
    }
  }
}
