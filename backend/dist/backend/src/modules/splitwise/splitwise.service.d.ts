import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { OAuthConnection } from '@database/entities';
import { SplitwiseClient } from './splitwise.client';
export declare class SplitwiseService {
    private readonly connectionRepository;
    private readonly configService;
    private readonly jwtService;
    private readonly client;
    private readonly logger;
    constructor(connectionRepository: Repository<OAuthConnection>, configService: ConfigService, jwtService: JwtService, client: SplitwiseClient);
    private getClientId;
    private getClientSecret;
    private getRedirectUri;
    private signState;
    private verifyState;
    getConnectUrl(userId: string): {
        url: string;
    };
    private exchangeCodeForToken;
    handleCallback(code: string, state: string, requestUserId?: string): Promise<OAuthConnection>;
    connectWithApiKey(userId: string, apiKey: string): Promise<OAuthConnection>;
    private upsertConnection;
    getStatus(userId: string): Promise<{
        connected: false;
        isActive?: undefined;
        email?: undefined;
        lastSyncedAt?: undefined;
        connectedAt?: undefined;
    } | {
        connected: true;
        isActive: boolean;
        email: string;
        lastSyncedAt: Date;
        connectedAt: Date;
    }>;
    ensureFreshAccessToken(connection: OAuthConnection): Promise<string>;
    disconnect(userId: string): Promise<void>;
}
