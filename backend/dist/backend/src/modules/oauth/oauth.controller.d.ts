import { OAuthService } from './oauth.service';
export declare class OAuthController {
    private readonly oauthService;
    private readonly logger;
    constructor(oauthService: OAuthService);
    getConnections(req: any): Promise<import("@database/entities").OAuthConnection[]>;
    connect(req: any, provider: string): Promise<{
        url: string;
    }>;
    callback(provider: string, code: string, state: string, oauthError?: string, errorDescription?: string): Promise<{
        url: string;
    }>;
    disconnect(req: any, connectionId: string): Promise<{
        message: string;
    }>;
    sync(req: any, connectionId: string): Promise<{
        message: string;
    }>;
}
