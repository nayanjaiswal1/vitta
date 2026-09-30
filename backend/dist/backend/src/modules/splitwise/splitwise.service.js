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
var SplitwiseService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const splitwise_client_1 = require("./splitwise.client");
const AUTHORIZE_URL = 'https://secure.splitwise.com/oauth/authorize';
const TOKEN_URL = 'https://secure.splitwise.com/oauth/token';
const STATE_PURPOSE = 'splitwise_oauth';
let SplitwiseService = SplitwiseService_1 = class SplitwiseService {
    constructor(connectionRepository, configService, jwtService, client) {
        this.connectionRepository = connectionRepository;
        this.configService = configService;
        this.jwtService = jwtService;
        this.client = client;
        this.logger = new common_1.Logger(SplitwiseService_1.name);
    }
    getClientId() {
        const clientId = this.configService.get('SPLITWISE_CLIENT_ID');
        if (!clientId) {
            throw new common_1.BadRequestException('Splitwise integration is not configured');
        }
        return clientId;
    }
    getClientSecret() {
        const secret = this.configService.get('SPLITWISE_CLIENT_SECRET');
        if (!secret) {
            throw new common_1.BadRequestException('Splitwise integration is not configured');
        }
        return secret;
    }
    getRedirectUri() {
        return (this.configService.get('SPLITWISE_REDIRECT_URI') ||
            `${this.configService.get('FRONTEND_URL')}/splitwise/callback`);
    }
    signState(userId) {
        const payload = { uid: userId, purpose: STATE_PURPOSE };
        return this.jwtService.sign(payload, { expiresIn: '10m' });
    }
    verifyState(state) {
        try {
            const payload = this.jwtService.verify(state);
            if (payload.purpose !== STATE_PURPOSE || !payload.uid) {
                throw new Error('Wrong state purpose');
            }
            return payload;
        }
        catch (error) {
            this.logger.warn(`Rejected Splitwise OAuth state: ${error.message}`);
            throw new common_1.BadRequestException('Invalid or expired Splitwise authorization state');
        }
    }
    getConnectUrl(userId) {
        const params = new URLSearchParams({
            response_type: 'code',
            client_id: this.getClientId(),
            redirect_uri: this.getRedirectUri(),
            state: this.signState(userId),
        });
        return { url: `${AUTHORIZE_URL}?${params.toString()}` };
    }
    async exchangeCodeForToken(code) {
        const response = await fetch(TOKEN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'authorization_code',
                code,
                redirect_uri: this.getRedirectUri(),
                client_id: this.getClientId(),
                client_secret: this.getClientSecret(),
            }).toString(),
        });
        if (!response.ok) {
            const body = await response.text().catch(() => '');
            this.logger.error(`Splitwise token exchange failed (${response.status}): ${body}`);
            throw new common_1.BadRequestException('Failed to exchange Splitwise authorization code');
        }
        const data = (await response.json());
        if (!data.access_token) {
            throw new common_1.BadRequestException('Splitwise did not return an access token');
        }
        return {
            accessToken: data.access_token,
            refreshToken: data.refresh_token ?? null,
            expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null,
        };
    }
    async handleCallback(code, state, requestUserId) {
        const { uid: userId } = this.verifyState(state);
        if (requestUserId && requestUserId !== userId) {
            throw new common_1.UnauthorizedException('Splitwise authorization state does not match this user');
        }
        const tokenData = await this.exchangeCodeForToken(code);
        const splitwiseUser = await this.client.getCurrentUser(tokenData.accessToken);
        return this.upsertConnection(userId, splitwiseUser, tokenData.accessToken, tokenData.refreshToken, tokenData.expiresAt);
    }
    async connectWithApiKey(userId, apiKey) {
        let splitwiseUser;
        try {
            splitwiseUser = await this.client.getCurrentUser(apiKey);
        }
        catch (error) {
            if (error instanceof common_1.UnauthorizedException) {
                throw new common_1.BadRequestException('Invalid Splitwise API key');
            }
            throw error;
        }
        return this.upsertConnection(userId, splitwiseUser, apiKey, null, null);
    }
    async upsertConnection(userId, splitwiseUser, accessToken, refreshToken, tokenExpiresAt) {
        let connection = await this.connectionRepository.findOne({
            where: { userId, provider: entities_1.OAuthProvider.SPLITWISE },
        });
        if (!connection) {
            connection = this.connectionRepository.create({
                userId,
                provider: entities_1.OAuthProvider.SPLITWISE,
            });
        }
        connection.email = splitwiseUser.email || `splitwise-user-${splitwiseUser.id}`;
        connection.providerAccountId = String(splitwiseUser.id);
        connection.accessToken = accessToken;
        connection.refreshToken = refreshToken;
        connection.tokenExpiresAt = tokenExpiresAt;
        connection.isActive = true;
        connection.metadata = {
            firstName: splitwiseUser.first_name,
            lastName: splitwiseUser.last_name,
        };
        await this.connectionRepository.save(connection);
        this.logger.log(`Splitwise connected for user ${userId} (splitwise user ${splitwiseUser.id})`);
        return connection;
    }
    async getStatus(userId) {
        const connection = await this.connectionRepository.findOne({
            where: { userId, provider: entities_1.OAuthProvider.SPLITWISE },
        });
        if (!connection) {
            return { connected: false };
        }
        return {
            connected: true,
            isActive: connection.isActive,
            email: connection.email,
            lastSyncedAt: connection.lastSyncedAt,
            connectedAt: connection.createdAt,
        };
    }
    async ensureFreshAccessToken(connection) {
        const isExpired = connection.tokenExpiresAt ? connection.tokenExpiresAt <= new Date() : false;
        if (!isExpired || !connection.refreshToken) {
            return connection.accessToken;
        }
        const response = await fetch(TOKEN_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'refresh_token',
                refresh_token: connection.refreshToken,
                client_id: this.getClientId(),
                client_secret: this.getClientSecret(),
            }).toString(),
        });
        if (!response.ok) {
            const body = await response.text().catch(() => '');
            this.logger.error(`Splitwise token refresh failed (${response.status}): ${body}`);
            throw new common_1.UnauthorizedException('Splitwise session expired; please reconnect');
        }
        const data = (await response.json());
        if (!data.access_token) {
            throw new common_1.UnauthorizedException('Splitwise session expired; please reconnect');
        }
        connection.accessToken = data.access_token;
        if (data.refresh_token)
            connection.refreshToken = data.refresh_token;
        connection.tokenExpiresAt = data.expires_in
            ? new Date(Date.now() + data.expires_in * 1000)
            : null;
        await this.connectionRepository.save(connection);
        return connection.accessToken;
    }
    async disconnect(userId) {
        const connection = await this.connectionRepository.findOne({
            where: { userId, provider: entities_1.OAuthProvider.SPLITWISE },
        });
        if (!connection) {
            return;
        }
        connection.isActive = false;
        connection.accessToken = null;
        connection.refreshToken = null;
        await this.connectionRepository.save(connection);
        this.logger.log(`Splitwise disconnected for user ${userId} (imported data kept)`);
    }
};
exports.SplitwiseService = SplitwiseService;
exports.SplitwiseService = SplitwiseService = SplitwiseService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.OAuthConnection)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        config_1.ConfigService,
        jwt_1.JwtService,
        splitwise_client_1.SplitwiseClient])
], SplitwiseService);
//# sourceMappingURL=splitwise.service.js.map