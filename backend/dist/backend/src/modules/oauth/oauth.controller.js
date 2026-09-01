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
var OAuthController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OAuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const oauth_service_1 = require("./oauth.service");
let OAuthController = OAuthController_1 = class OAuthController {
    constructor(oauthService) {
        this.oauthService = oauthService;
        this.logger = new common_1.Logger(OAuthController_1.name);
    }
    async getConnections(req) {
        const userId = req.user?.id || req.user?.userId;
        return this.oauthService.getConnections(userId);
    }
    async connect(req, provider) {
        const userId = req.user?.id || req.user?.userId;
        return this.oauthService.initiateConnection(userId, provider);
    }
    async callback(provider, code, state, oauthError, errorDescription) {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
        try {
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
            if (!code || !state) {
                this.logger.error('Missing required OAuth parameters', {
                    hasCode: !!code,
                    hasState: !!state,
                });
                return {
                    url: `${frontendUrl}/settings/oauth?error=true&message=Invalid OAuth callback`,
                };
            }
            let stateData;
            try {
                const decodedState = Buffer.from(state, 'base64').toString('utf-8');
                stateData = JSON.parse(decodedState);
                if (!stateData.userId) {
                    throw new Error('State missing userId');
                }
                if (stateData.timestamp) {
                    const stateAge = Date.now() - stateData.timestamp;
                    const MAX_STATE_AGE = 10 * 60 * 1000;
                    if (stateAge > MAX_STATE_AGE) {
                        throw new Error('State parameter expired');
                    }
                }
            }
            catch (stateError) {
                this.logger.error('Invalid state parameter', {
                    error: stateError.message,
                    state: state.substring(0, 20) + '...',
                });
                return {
                    url: `${frontendUrl}/settings/oauth?error=true&message=Invalid request state`,
                };
            }
            const userId = stateData.userId;
            await this.oauthService.handleCallback(userId, provider, code);
            return {
                url: `${frontendUrl}/settings/oauth?success=true&provider=${encodeURIComponent(provider)}`,
            };
        }
        catch (error) {
            this.logger.error('OAuth callback error', {
                provider,
                error: error.message,
                stack: error.stack,
            });
            return {
                url: `${frontendUrl}/settings/oauth?error=true&message=Authentication failed`,
            };
        }
    }
    async disconnect(req, connectionId) {
        const userId = req.user?.id || req.user?.userId;
        await this.oauthService.disconnect(userId, connectionId);
        return { message: 'Connection disconnected successfully' };
    }
    async sync(req, connectionId) {
        const userId = req.user?.id || req.user?.userId;
        await this.oauthService.syncConnection(userId, connectionId);
        return { message: 'Connection synced successfully' };
    }
};
exports.OAuthController = OAuthController;
__decorate([
    (0, common_1.Get)('connections'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get OAuth connections' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns list of OAuth connections' }),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], OAuthController.prototype, "getConnections", null);
__decorate([
    (0, common_1.Post)('connect/:provider'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Initiate OAuth connection' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns OAuth authorization URL' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('provider')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OAuthController.prototype, "connect", null);
__decorate([
    (0, common_1.Get)('callback/:provider'),
    (0, common_1.Redirect)(),
    (0, swagger_1.ApiOperation)({ summary: 'OAuth callback handler' }),
    __param(0, (0, common_1.Param)('provider')),
    __param(1, (0, common_1.Query)('code')),
    __param(2, (0, common_1.Query)('state')),
    __param(3, (0, common_1.Query)('error')),
    __param(4, (0, common_1.Query)('error_description')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, String, String, String]),
    __metadata("design:returntype", Promise)
], OAuthController.prototype, "callback", null);
__decorate([
    (0, common_1.Delete)('connections/:id'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Disconnect OAuth connection' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Connection disconnected successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OAuthController.prototype, "disconnect", null);
__decorate([
    (0, common_1.Post)('connections/:id/sync'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Sync OAuth connection' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Connection synced successfully' }),
    __param(0, (0, common_1.Request)()),
    __param(1, (0, common_1.Param)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String]),
    __metadata("design:returntype", Promise)
], OAuthController.prototype, "sync", null);
exports.OAuthController = OAuthController = OAuthController_1 = __decorate([
    (0, swagger_1.ApiTags)('OAuth'),
    (0, common_1.Controller)('oauth'),
    __metadata("design:paramtypes", [oauth_service_1.OAuthService])
], OAuthController);
//# sourceMappingURL=oauth.controller.js.map