"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var OAuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OAuthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const entities_1 = require("../../database/entities");
let OAuthService = OAuthService_1 = class OAuthService {
    constructor(oauthConnectionRepository, userRepository, emailConnectionRepository, configService) {
        this.oauthConnectionRepository = oauthConnectionRepository;
        this.userRepository = userRepository;
        this.emailConnectionRepository = emailConnectionRepository;
        this.configService = configService;
        this.logger = new common_1.Logger(OAuthService_1.name);
    }
    async getConnections(userId) {
        return this.oauthConnectionRepository.find({
            where: { userId, provider: (0, typeorm_2.Not)(entities_1.OAuthProvider.SPLITWISE) },
            order: { createdAt: 'DESC' },
            select: ['id', 'provider', 'email', 'isActive', 'lastSyncedAt', 'createdAt'],
        });
    }
    async getConnection(userId, connectionId) {
        const connection = await this.oauthConnectionRepository.findOne({
            where: { id: connectionId, userId, provider: (0, typeorm_2.Not)(entities_1.OAuthProvider.SPLITWISE) },
        });
        if (!connection) {
            throw new common_1.NotFoundException('OAuth connection not found');
        }
        return connection;
    }
    async initiateConnection(userId, provider) {
        const providerEnum = this.validateProvider(provider);
        const authUrl = this.generateAuthUrl(providerEnum, userId);
        this.logger.log(`Initiated OAuth connection for user ${userId} with provider ${provider}`);
        return { url: authUrl };
    }
    async handleCallback(userId, provider, code) {
        const tokenData = await this.exchangeCodeForTokens(provider, code);
        const providerUserInfo = await this.getProviderUserInfo(provider, tokenData.accessToken);
        let connection = await this.oauthConnectionRepository.findOne({
            where: { userId, provider },
        });
        if (connection) {
            connection.accessToken = tokenData.accessToken;
            connection.refreshToken = tokenData.refreshToken;
            connection.tokenExpiresAt = tokenData.expiresAt;
            connection.email = providerUserInfo.email;
            connection.providerAccountId = providerUserInfo.id;
            connection.isActive = true;
            connection.lastSyncedAt = new Date();
        }
        else {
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
        this.logger.log(`OAuth connection created/updated for user ${userId} with provider ${provider}`);
        if (provider === entities_1.OAuthProvider.GOOGLE) {
            await this.createOrUpdateEmailConnection(userId, connection);
        }
        return connection;
    }
    async createOrUpdateEmailConnection(userId, oauthConnection) {
        try {
            let emailConnection = await this.emailConnectionRepository.findOne({
                where: { userId, provider: entities_1.EmailProvider.GMAIL },
            });
            if (emailConnection) {
                emailConnection.accessToken = oauthConnection.accessToken;
                emailConnection.refreshToken = oauthConnection.refreshToken;
                emailConnection.tokenExpiresAt = oauthConnection.tokenExpiresAt;
                emailConnection.status = entities_1.EmailConnectionStatus.CONNECTED;
                emailConnection.email = oauthConnection.email;
                emailConnection.errorMessage = null;
                this.logger.log(`Updated EmailConnection for user ${userId}`);
            }
            else {
                emailConnection = this.emailConnectionRepository.create({
                    userId,
                    email: oauthConnection.email,
                    provider: entities_1.EmailProvider.GMAIL,
                    accessToken: oauthConnection.accessToken,
                    refreshToken: oauthConnection.refreshToken,
                    tokenExpiresAt: oauthConnection.tokenExpiresAt,
                    status: entities_1.EmailConnectionStatus.CONNECTED,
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
        }
        catch (error) {
            this.logger.error(`Failed to create/update EmailConnection: ${error.message}`, error.stack);
        }
    }
    async disconnect(userId, connectionId) {
        const connection = await this.getConnection(userId, connectionId);
        await this.oauthConnectionRepository.remove(connection);
        this.logger.log(`OAuth connection ${connectionId} disconnected for user ${userId}`);
    }
    async syncConnection(userId, connectionId) {
        const connection = await this.getConnection(userId, connectionId);
        if (!connection.isActive) {
            throw new common_1.BadRequestException('Connection is not active');
        }
        if (this.isTokenExpired(connection.tokenExpiresAt)) {
            await this.refreshAccessToken(connection);
        }
        await this.performSync(connection);
        connection.lastSyncedAt = new Date();
        await this.oauthConnectionRepository.save(connection);
        this.logger.log(`OAuth connection ${connectionId} synced for user ${userId}`);
    }
    async refreshAccessToken(connection) {
        if (!connection.refreshToken) {
            throw new common_1.BadRequestException('No refresh token available');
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
    isTokenExpired(expiresAt) {
        if (!expiresAt)
            return false;
        return new Date() >= expiresAt;
    }
    validateProvider(provider) {
        if (!OAuthService_1.SUPPORTED_PROVIDERS.includes(provider)) {
            throw new common_1.BadRequestException(`Invalid OAuth provider: ${provider}`);
        }
        return provider;
    }
    generateAuthUrl(provider, userId) {
        const baseUrls = {
            [entities_1.OAuthProvider.GOOGLE]: 'https://accounts.google.com/o/oauth2/v2/auth',
            [entities_1.OAuthProvider.MICROSOFT]: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
            [entities_1.OAuthProvider.GITHUB]: 'https://github.com/login/oauth/authorize',
            [entities_1.OAuthProvider.APPLE]: 'https://appleid.apple.com/auth/authorize',
        };
        const clientIds = {
            [entities_1.OAuthProvider.GOOGLE]: this.configService.get('GOOGLE_CLIENT_ID', ''),
            [entities_1.OAuthProvider.MICROSOFT]: this.configService.get('MICROSOFT_CLIENT_ID', ''),
            [entities_1.OAuthProvider.GITHUB]: this.configService.get('GITHUB_CLIENT_ID', ''),
            [entities_1.OAuthProvider.APPLE]: this.configService.get('APPLE_CLIENT_ID', ''),
        };
        const scopes = {
            [entities_1.OAuthProvider.GOOGLE]: 'openid email profile https://www.googleapis.com/auth/gmail.readonly',
            [entities_1.OAuthProvider.MICROSOFT]: 'openid email profile Mail.Read',
            [entities_1.OAuthProvider.GITHUB]: 'read:user user:email',
            [entities_1.OAuthProvider.APPLE]: 'name email',
        };
        const redirectUri = `${this.getBackendApiBaseUrl()}/oauth/callback/${provider}`;
        const params = new URLSearchParams({
            client_id: clientIds[provider],
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: scopes[provider],
            state: Buffer.from(JSON.stringify({ userId })).toString('base64'),
        });
        if (provider === entities_1.OAuthProvider.GOOGLE) {
            params.set('access_type', 'offline');
            params.set('prompt', 'consent');
        }
        return `${baseUrls[provider]}?${params.toString()}`;
    }
    async exchangeCodeForTokens(provider, code) {
        const redirectUri = `${this.getBackendApiBaseUrl()}/oauth/callback/${provider}`;
        switch (provider) {
            case entities_1.OAuthProvider.GOOGLE:
                return this.exchangeGoogleToken(code, redirectUri);
            case entities_1.OAuthProvider.MICROSOFT:
                return this.exchangeMicrosoftToken(code, redirectUri);
            case entities_1.OAuthProvider.GITHUB:
                return this.exchangeGithubToken(code, redirectUri);
            default:
                throw new common_1.BadRequestException(`Unsupported provider: ${provider}`);
        }
    }
    getBackendApiBaseUrl() {
        const backendUrl = this.configService.get('BACKEND_URL', 'http://localhost:3000');
        const apiPrefix = this.configService.get('API_PREFIX', 'api').replace(/^\/+|\/+$/g, '');
        const normalizedBase = backendUrl.replace(/\/+$/g, '');
        return normalizedBase.endsWith(`/${apiPrefix}`)
            ? normalizedBase
            : `${normalizedBase}/${apiPrefix}`;
    }
    async exchangeGoogleToken(code, redirectUri) {
        const clientId = this.configService.get('GOOGLE_CLIENT_ID');
        const clientSecret = this.configService.get('GOOGLE_CLIENT_SECRET');
        if (!clientId || !clientSecret) {
            this.logger.error('Google OAuth configuration is missing', {
                hasClientId: !!clientId,
                hasClientSecret: !!clientSecret,
            });
            throw new common_1.InternalServerErrorException('Google OAuth is not properly configured');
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
                throw new common_1.BadRequestException(errorData.error_description || 'Failed to exchange Google authorization code');
            }
            const data = await response.json();
            if (!data.access_token) {
                this.logger.error('Google token exchange returned no access token', { data });
                throw new common_1.BadRequestException('Invalid response from Google OAuth');
            }
            if (!data.refresh_token) {
                this.logger.warn('Google did not return a refresh token. User may need to re-authorize.');
            }
            return {
                accessToken: data.access_token,
                refreshToken: data.refresh_token || null,
                expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
            };
        }
        catch (error) {
            if (error instanceof common_1.BadRequestException || error instanceof common_1.InternalServerErrorException) {
                throw error;
            }
            this.logger.error('Google token exchange failed with unexpected error', {
                error: error.message,
                stack: error.stack,
            });
            throw new common_1.BadRequestException('Failed to exchange Google authorization code');
        }
    }
    async exchangeMicrosoftToken(code, redirectUri) {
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
        }
        catch (error) {
            this.logger.error('Microsoft token exchange failed:', error);
            throw new common_1.BadRequestException('Failed to exchange Microsoft authorization code');
        }
    }
    async exchangeGithubToken(code, redirectUri) {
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
                expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
            };
        }
        catch (error) {
            this.logger.error('GitHub token exchange failed:', error);
            throw new common_1.BadRequestException('Failed to exchange GitHub authorization code');
        }
    }
    async getProviderUserInfo(provider, accessToken) {
        switch (provider) {
            case entities_1.OAuthProvider.GOOGLE:
                return this.getGoogleUserInfo(accessToken);
            case entities_1.OAuthProvider.MICROSOFT:
                return this.getMicrosoftUserInfo(accessToken);
            case entities_1.OAuthProvider.GITHUB:
                return this.getGithubUserInfo(accessToken);
            default:
                throw new common_1.BadRequestException(`Unsupported provider: ${provider}`);
        }
    }
    async getGoogleUserInfo(accessToken) {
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
        }
        catch (error) {
            this.logger.error('Failed to fetch Google user info:', error);
            throw new common_1.BadRequestException('Failed to fetch user information from Google');
        }
    }
    async getMicrosoftUserInfo(accessToken) {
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
        }
        catch (error) {
            this.logger.error('Failed to fetch Microsoft user info:', error);
            throw new common_1.BadRequestException('Failed to fetch user information from Microsoft');
        }
    }
    async getGithubUserInfo(accessToken) {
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
            const primaryEmail = emailsData.find((e) => e.primary)?.email || emailsData[0]?.email;
            return {
                id: userData.id.toString(),
                email: primaryEmail || userData.email,
            };
        }
        catch (error) {
            this.logger.error('Failed to fetch GitHub user info:', error);
            throw new common_1.BadRequestException('Failed to fetch user information from GitHub');
        }
    }
    async refreshToken(provider, refreshToken) {
        switch (provider) {
            case entities_1.OAuthProvider.GOOGLE:
                return this.refreshGoogleToken(refreshToken);
            case entities_1.OAuthProvider.MICROSOFT:
                return this.refreshMicrosoftToken(refreshToken);
            case entities_1.OAuthProvider.GITHUB:
                return {
                    accessToken: refreshToken,
                    expiresAt: new Date(Date.now() + 365 * 24 * 3600 * 1000),
                };
            default:
                throw new common_1.BadRequestException(`Unsupported provider: ${provider}`);
        }
    }
    async refreshGoogleToken(refreshToken) {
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
        }
        catch (error) {
            this.logger.error('Google token refresh failed:', error);
            throw new common_1.BadRequestException('Failed to refresh Google access token');
        }
    }
    async refreshMicrosoftToken(refreshToken) {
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
        }
        catch (error) {
            this.logger.error('Microsoft token refresh failed:', error);
            throw new common_1.BadRequestException('Failed to refresh Microsoft access token');
        }
    }
    async performSync(connection) {
        try {
            switch (connection.provider) {
                case entities_1.OAuthProvider.GOOGLE:
                    await this.syncGoogleData(connection);
                    break;
                case entities_1.OAuthProvider.MICROSOFT:
                    await this.syncMicrosoftData(connection);
                    break;
                case entities_1.OAuthProvider.GITHUB:
                    await this.syncGithubData(connection);
                    break;
                default:
                    this.logger.warn(`Sync not implemented for provider: ${connection.provider}`);
            }
        }
        catch (error) {
            this.logger.error(`Failed to sync data from ${connection.provider}:`, error);
            throw new common_1.BadRequestException(`Failed to sync data from ${connection.provider}`);
        }
    }
    async syncGoogleData(connection) {
        try {
            const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?q=category:promotions OR category:updates&maxResults=50', {
                headers: {
                    Authorization: `Bearer ${connection.accessToken}`,
                },
            });
            if (!response.ok) {
                throw new Error('Failed to fetch Gmail messages');
            }
            const data = await response.json();
            const metadata = {
                lastSyncedMessageCount: data.messages?.length || 0,
                syncedAt: new Date().toISOString(),
            };
            connection.metadata = metadata;
            this.logger.log(`Synced ${data.messages?.length || 0} Gmail messages for connection ${connection.id}`);
        }
        catch (error) {
            this.logger.error('Failed to sync Google data:', error);
            throw error;
        }
    }
    async syncMicrosoftData(connection) {
        try {
            const response = await fetch('https://graph.microsoft.com/v1.0/me/messages?$top=50&$filter=isRead eq false', {
                headers: {
                    Authorization: `Bearer ${connection.accessToken}`,
                },
            });
            if (!response.ok) {
                throw new Error('Failed to fetch Outlook messages');
            }
            const data = await response.json();
            const metadata = {
                lastSyncedMessageCount: data.value?.length || 0,
                syncedAt: new Date().toISOString(),
            };
            connection.metadata = metadata;
            this.logger.log(`Synced ${data.value?.length || 0} Outlook messages for connection ${connection.id}`);
        }
        catch (error) {
            this.logger.error('Failed to sync Microsoft data:', error);
            throw error;
        }
    }
    async syncGithubData(connection) {
        try {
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
            const metadata = {
                lastSyncedRepoCount: data.length || 0,
                syncedAt: new Date().toISOString(),
            };
            connection.metadata = metadata;
            this.logger.log(`Synced ${data.length || 0} GitHub repositories for connection ${connection.id}`);
        }
        catch (error) {
            this.logger.error('Failed to sync GitHub data:', error);
            throw error;
        }
    }
};
exports.OAuthService = OAuthService;
OAuthService.SUPPORTED_PROVIDERS = [
    entities_1.OAuthProvider.GOOGLE,
    entities_1.OAuthProvider.MICROSOFT,
    entities_1.OAuthProvider.GITHUB,
    entities_1.OAuthProvider.APPLE,
];
exports.OAuthService = OAuthService = OAuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.OAuthConnection)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.EmailConnection)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService])
], OAuthService);
//# sourceMappingURL=oauth.service.js.map