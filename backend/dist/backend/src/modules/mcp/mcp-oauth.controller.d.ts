import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { McpOAuthClient, McpAuthCode } from '@database/entities';
import { ApiTokensService } from '@modules/api-tokens/api-tokens.service';
export declare class McpOAuthController {
    private readonly clientRepo;
    private readonly codeRepo;
    private readonly apiTokensService;
    private readonly configService;
    constructor(clientRepo: Repository<McpOAuthClient>, codeRepo: Repository<McpAuthCode>, apiTokensService: ApiTokensService, configService: ConfigService);
    authorizationServerMetadata(req: Request): {
        issuer: string;
        authorization_endpoint: string;
        token_endpoint: string;
        registration_endpoint: string;
        revocation_endpoint: string;
        response_types_supported: string[];
        grant_types_supported: string[];
        code_challenge_methods_supported: string[];
        token_endpoint_auth_methods_supported: string[];
    };
    protectedResourceMetadata(req: Request): {
        resource: string;
        authorization_servers: string[];
        scopes_supported: string[];
        bearer_methods_supported: string[];
    };
    register(body: {
        client_name?: string;
        redirect_uris?: string[];
    }): Promise<{
        client_id: string;
        client_name: string;
        redirect_uris: string[];
        token_endpoint_auth_method: string;
        grant_types: string[];
        response_types: string[];
    }>;
    authorize(responseType: string, clientId: string, redirectUri: string, codeChallenge: string, codeChallengeMethod: string, scope: string, state: string, resource: string, req: Request, res: Response): Promise<void>;
    consent(userId: string, body: {
        client_id: string;
        redirect_uri: string;
        code_challenge: string;
        scope?: string;
        state?: string;
    }): Promise<{
        redirectTo: string;
    }>;
    token(body: {
        grant_type: string;
        code?: string;
        redirect_uri?: string;
        client_id?: string;
        code_verifier?: string;
        refresh_token?: string;
        resource?: string;
    }, req: Request): Promise<{
        access_token: string;
        token_type: string;
        expires_in: number;
        refresh_token: string;
        scope: string;
    }>;
    revoke(body: {
        token?: string;
    }): Promise<{
        revoked: boolean;
    }>;
    private exchangeAuthorizationCode;
    private exchangeRefreshToken;
    private issueTokenPair;
}
