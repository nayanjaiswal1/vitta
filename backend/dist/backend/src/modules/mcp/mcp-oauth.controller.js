"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.McpOAuthController = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const crypto = __importStar(require("crypto"));
const entities_1 = require("../../database/entities");
const api_tokens_service_1 = require("../api-tokens/api-tokens.service");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const AUTH_CODE_TTL_MS = 10 * 60 * 1000;
const ACCESS_TOKEN_TTL_MS = 60 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
function randomOpaqueToken(bytes = 32) {
    return crypto.randomBytes(bytes).toString('base64url');
}
function sha256Hex(value) {
    return crypto.createHash('sha256').update(value).digest('hex');
}
function sha256Base64Url(value) {
    return crypto.createHash('sha256').update(value).digest('base64url');
}
function originOf(req) {
    return `${req.protocol}://${req.get('host')}`;
}
function canonicalResource(req) {
    return `${originOf(req)}/mcp`;
}
function assertValidResource(resource, req) {
    if (resource && resource !== canonicalResource(req)) {
        throw new common_1.HttpException(`resource must be ${canonicalResource(req)}, got: ${resource}`, common_1.HttpStatus.BAD_REQUEST);
    }
}
let McpOAuthController = class McpOAuthController {
    constructor(clientRepo, codeRepo, apiTokensService, configService) {
        this.clientRepo = clientRepo;
        this.codeRepo = codeRepo;
        this.apiTokensService = apiTokensService;
        this.configService = configService;
    }
    authorizationServerMetadata(req) {
        const issuer = originOf(req);
        return {
            issuer,
            authorization_endpoint: `${issuer}/oauth/authorize`,
            token_endpoint: `${issuer}/oauth/token`,
            registration_endpoint: `${issuer}/oauth/register`,
            revocation_endpoint: `${issuer}/oauth/revoke`,
            response_types_supported: ['code'],
            grant_types_supported: ['authorization_code', 'refresh_token'],
            code_challenge_methods_supported: ['S256'],
            token_endpoint_auth_methods_supported: ['none'],
        };
    }
    protectedResourceMetadata(req) {
        const issuer = originOf(req);
        return {
            resource: `${issuer}/mcp`,
            authorization_servers: [issuer],
            scopes_supported: ['read', 'write'],
            bearer_methods_supported: ['header'],
        };
    }
    async register(body) {
        const redirectUris = body.redirect_uris || [];
        if (!body.client_name || redirectUris.length === 0) {
            throw new common_1.HttpException('client_name and redirect_uris are required', common_1.HttpStatus.BAD_REQUEST);
        }
        for (const uri of redirectUris) {
            let parsed;
            try {
                parsed = new URL(uri);
            }
            catch {
                throw new common_1.HttpException(`Invalid redirect_uri: ${uri}`, common_1.HttpStatus.BAD_REQUEST);
            }
            const isLoopback = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
            if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
                throw new common_1.HttpException(`redirect_uri must be https (or http on localhost): ${uri}`, common_1.HttpStatus.BAD_REQUEST);
            }
            if (parsed.hash) {
                throw new common_1.HttpException(`redirect_uri must not contain a fragment: ${uri}`, common_1.HttpStatus.BAD_REQUEST);
            }
        }
        const client = this.clientRepo.create({
            clientId: randomOpaqueToken(16),
            clientName: body.client_name,
            redirectUris,
            scopes: ['read', 'write'],
        });
        await this.clientRepo.save(client);
        return {
            client_id: client.clientId,
            client_name: client.clientName,
            redirect_uris: client.redirectUris,
            token_endpoint_auth_method: 'none',
            grant_types: ['authorization_code', 'refresh_token'],
            response_types: ['code'],
        };
    }
    async authorize(responseType, clientId, redirectUri, codeChallenge, codeChallengeMethod, scope, state, resource, req, res) {
        const client = clientId ? await this.clientRepo.findOne({ where: { clientId } }) : null;
        if (responseType !== 'code' ||
            !client ||
            !redirectUri ||
            !client.redirectUris.includes(redirectUri) ||
            codeChallengeMethod !== 'S256' ||
            !codeChallenge) {
            throw new common_1.HttpException('Invalid authorization request', common_1.HttpStatus.BAD_REQUEST);
        }
        assertValidResource(resource, req);
        const frontendUrl = this.configService.get('app.frontendUrl');
        const params = new URLSearchParams({
            client_id: clientId,
            client_name: client.clientName,
            redirect_uri: redirectUri,
            code_challenge: codeChallenge,
            scope: scope || 'read write',
            state: state || '',
        });
        return res.redirect(`${frontendUrl}/mcp/consent?${params.toString()}`);
    }
    async consent(userId, body) {
        const client = await this.clientRepo.findOne({ where: { clientId: body.client_id } });
        if (!client ||
            !body.redirect_uri ||
            !client.redirectUris.includes(body.redirect_uri) ||
            !body.code_challenge) {
            throw new common_1.HttpException('Invalid consent request', common_1.HttpStatus.BAD_REQUEST);
        }
        const requestedScopes = (body.scope || 'read write').split(' ').filter(Boolean);
        const grantedScopes = requestedScopes.filter((s) => client.scopes.includes(s));
        const rawCode = randomOpaqueToken(32);
        const authCode = this.codeRepo.create({
            codeHash: sha256Hex(rawCode),
            clientId: client.clientId,
            userId,
            redirectUri: body.redirect_uri,
            codeChallenge: body.code_challenge,
            scopes: grantedScopes,
            expiresAt: new Date(Date.now() + AUTH_CODE_TTL_MS),
            usedAt: null,
        });
        await this.codeRepo.save(authCode);
        const redirectTo = new URL(body.redirect_uri);
        redirectTo.searchParams.set('code', rawCode);
        if (body.state)
            redirectTo.searchParams.set('state', body.state);
        return { redirectTo: redirectTo.toString() };
    }
    async token(body, req) {
        assertValidResource(body.resource, req);
        if (body.grant_type === 'authorization_code') {
            return this.exchangeAuthorizationCode(body);
        }
        if (body.grant_type === 'refresh_token') {
            return this.exchangeRefreshToken(body);
        }
        throw new common_1.HttpException('Unsupported grant_type', common_1.HttpStatus.BAD_REQUEST);
    }
    async revoke(body) {
        if (body.token) {
            await this.apiTokensService.revokeByRawToken(body.token);
        }
        return { revoked: true };
    }
    async exchangeAuthorizationCode(body) {
        if (!body.code || !body.redirect_uri || !body.client_id || !body.code_verifier) {
            throw new common_1.HttpException('Missing required parameters', common_1.HttpStatus.BAD_REQUEST);
        }
        const authCode = await this.codeRepo.findOne({ where: { codeHash: sha256Hex(body.code) } });
        const valid = authCode &&
            !authCode.usedAt &&
            authCode.expiresAt.getTime() > Date.now() &&
            authCode.clientId === body.client_id &&
            authCode.redirectUri === body.redirect_uri &&
            sha256Base64Url(body.code_verifier) === authCode.codeChallenge;
        if (!valid) {
            throw new common_1.HttpException('Invalid or expired authorization code', common_1.HttpStatus.BAD_REQUEST);
        }
        authCode.usedAt = new Date();
        await this.codeRepo.save(authCode);
        return this.issueTokenPair(authCode.userId, authCode.clientId, authCode.scopes);
    }
    async exchangeRefreshToken(body) {
        if (!body.refresh_token || !body.client_id) {
            throw new common_1.HttpException('Missing required parameters', common_1.HttpStatus.BAD_REQUEST);
        }
        const token = await this.apiTokensService.validateToken(body.refresh_token);
        if (!token || !token.name.endsWith(`mcp:${body.client_id}:refresh`)) {
            throw new common_1.HttpException('Invalid refresh token', common_1.HttpStatus.BAD_REQUEST);
        }
        await this.apiTokensService.revoke(token.id, token.userId);
        return this.issueTokenPair(token.userId, body.client_id, token.scopes);
    }
    async issueTokenPair(userId, clientId, scopes) {
        const grantedScopes = scopes.length ? scopes : ['read'];
        const client = await this.clientRepo.findOne({ where: { clientId } });
        const label = client?.clientName || 'MCP client';
        const access = await this.apiTokensService.create(userId, {
            name: `${label} · mcp:${clientId}:access`,
            scopes: grantedScopes,
            expiresAt: new Date(Date.now() + ACCESS_TOKEN_TTL_MS).toISOString(),
        });
        const refresh = await this.apiTokensService.create(userId, {
            name: `${label} · mcp:${clientId}:refresh`,
            scopes: grantedScopes,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString(),
        });
        return {
            access_token: access.rawToken,
            token_type: 'Bearer',
            expires_in: ACCESS_TOKEN_TTL_MS / 1000,
            refresh_token: refresh.rawToken,
            scope: grantedScopes.join(' '),
        };
    }
};
exports.McpOAuthController = McpOAuthController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('.well-known/oauth-authorization-server'),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], McpOAuthController.prototype, "authorizationServerMetadata", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)(['.well-known/oauth-protected-resource', '.well-known/oauth-protected-resource/mcp']),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], McpOAuthController.prototype, "protectedResourceMetadata", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)(['oauth/register', 'register']),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], McpOAuthController.prototype, "register", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('oauth/authorize'),
    __param(0, (0, common_1.Query)('response_type')),
    __param(1, (0, common_1.Query)('client_id')),
    __param(2, (0, common_1.Query)('redirect_uri')),
    __param(3, (0, common_1.Query)('code_challenge')),
    __param(4, (0, common_1.Query)('code_challenge_method')),
    __param(5, (0, common_1.Query)('scope')),
    __param(6, (0, common_1.Query)('state')),
    __param(7, (0, common_1.Query)('resource')),
    __param(8, (0, common_1.Req)()),
    __param(9, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String, String, String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], McpOAuthController.prototype, "authorize", null);
__decorate([
    (0, common_1.Post)('oauth/consent'),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], McpOAuthController.prototype, "consent", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('oauth/token'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], McpOAuthController.prototype, "token", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('oauth/revoke'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], McpOAuthController.prototype, "revoke", null);
exports.McpOAuthController = McpOAuthController = __decorate([
    (0, common_1.Controller)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.McpOAuthClient)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.McpAuthCode)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        api_tokens_service_1.ApiTokensService,
        config_1.ConfigService])
], McpOAuthController);
//# sourceMappingURL=mcp-oauth.controller.js.map