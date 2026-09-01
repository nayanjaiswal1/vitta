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
var AuthController_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const throttler_1 = require("@nestjs/throttler");
const auth_service_1 = require("./auth.service");
const register_dto_1 = require("./dto/register.dto");
const login_dto_1 = require("./dto/login.dto");
const login_2fa_dto_1 = require("./dto/login-2fa.dto");
const verify_2fa_dto_1 = require("./dto/verify-2fa.dto");
const password_reset_request_dto_1 = require("./dto/password-reset-request.dto");
const password_reset_dto_1 = require("./dto/password-reset.dto");
const google_oauth_dto_1 = require("./dto/google-oauth.dto");
const public_decorator_1 = require("../../common/decorators/public.decorator");
const block_demo_decorator_1 = require("../../common/decorators/block-demo.decorator");
const jwt_auth_guard_1 = require("../../common/guards/jwt-auth.guard");
const current_user_decorator_1 = require("../../common/decorators/current-user.decorator");
const entities_1 = require("../../database/entities");
const index_1 = require("../../../../shared/constants/index");
const bull_1 = require("@nestjs/bull");
const auth_jobs_processor_1 = require("./auth-jobs.processor");
let AuthController = AuthController_1 = class AuthController {
    constructor(authService, authJobsQueue) {
        this.authService = authService;
        this.authJobsQueue = authJobsQueue;
        this.logger = new common_1.Logger(AuthController_1.name);
    }
    setAuthCookies(res, accessToken, refreshToken) {
        const isProduction = process.env.NODE_ENV === 'production';
        const sameSite = isProduction ? 'strict' : 'lax';
        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite,
            maxAge: index_1.COOKIE_EXPIRY.ACCESS_TOKEN,
            path: '/',
        });
        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: isProduction,
            sameSite,
            maxAge: index_1.COOKIE_EXPIRY.REFRESH_TOKEN,
            path: '/',
        });
    }
    clearAuthCookies(res) {
        const isProduction = process.env.NODE_ENV === 'production';
        res.clearCookie('accessToken', {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'strict' : 'lax',
            path: '/',
        });
        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'strict' : 'lax',
            path: '/',
        });
    }
    async register(registerDto, req, res) {
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = this.getClientIp(req);
        const result = await this.authService.register(registerDto, userAgent, ipAddress);
        this.setAuthCookies(res, result.accessToken, result.refreshToken);
        return {
            user: result.user,
        };
    }
    async login(loginDto, req, res) {
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = this.getClientIp(req);
        const result = await this.authService.login(loginDto, userAgent, ipAddress);
        if ('requires2FA' in result && result.requires2FA) {
            return result;
        }
        if ('accessToken' in result && 'refreshToken' in result) {
            this.setAuthCookies(res, result.accessToken, result.refreshToken);
        }
        return {
            user: 'user' in result ? result.user : undefined,
        };
    }
    async demoLogin(req, res) {
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        const result = await this.authService.demoLogin(userAgent, ipAddress);
        this.setAuthCookies(res, result.accessToken, result.refreshToken);
        return {
            user: result.user,
            message: 'Logged in as demo user. Some features are restricted.',
        };
    }
    async refresh(req, res) {
        const refreshToken = req.cookies?.refreshToken;
        if (!refreshToken) {
            throw new common_1.UnauthorizedException('No refresh token provided');
        }
        const result = await this.authService.refreshToken(refreshToken);
        this.setAuthCookies(res, result.accessToken, result.refreshToken);
        return {
            message: 'Token refreshed successfully',
        };
    }
    async googleCallback(code, res) {
        return this.authService.handleGoogleCallback(code, res);
    }
    async googleOAuthPost(googleOAuthDto, req, res) {
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        const acceptTokens = req.headers['x-return-tokens'] === 'true';
        this.logger.log('Google OAuth request received', {
            hasCode: !!googleOAuthDto.code,
            codeLength: googleOAuthDto.code?.length,
            userAgent,
            ipAddress,
            acceptTokens,
        });
        const result = await this.authService.googleOAuth(googleOAuthDto.code, googleOAuthDto.state, userAgent, ipAddress, googleOAuthDto.redirectUri);
        if (!acceptTokens) {
            this.setAuthCookies(res, result.accessToken, result.refreshToken);
            return {
                user: result.user,
            };
        }
        return {
            user: result.user,
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
        };
    }
    async enable2FA(userId) {
        return this.authService.enable2FA(userId);
    }
    async verify2FASetup(userId, verify2FADto) {
        return this.authService.verify2FASetup(userId, verify2FADto);
    }
    async disable2FA(userId, verify2FADto) {
        return this.authService.disable2FA(userId, verify2FADto);
    }
    async login2FA(login2FADto, req, res) {
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
        const result = await this.authService.login2FA(login2FADto, userAgent, ipAddress);
        this.setAuthCookies(res, result.accessToken, result.refreshToken);
        return {
            user: result.user,
        };
    }
    async verifyEmail(token) {
        return this.authService.verifyEmail(token);
    }
    async resendVerification(email) {
        return this.authService.resendVerificationEmail(email);
    }
    async requestPasswordReset(passwordResetRequestDto) {
        return this.authService.requestPasswordReset(passwordResetRequestDto);
    }
    async resetPassword(passwordResetDto) {
        return this.authService.resetPassword(passwordResetDto);
    }
    async getCurrentUser(user) {
        return {
            user,
        };
    }
    async logout(user, res) {
        const isDemo = user.isDemo || false;
        const userId = user.id;
        const userWithSession = user;
        if (userWithSession.sessionId) {
            try {
                await this.authService.revokeSession(userWithSession.sessionId, userId);
            }
            catch (error) {
                this.logger.warn(`Error revoking session during logout: ${error.message}`);
            }
        }
        this.clearAuthCookies(res);
        if (isDemo) {
            this.logger.log(`Scheduling cleanup for demo user ${userId}`);
            await this.authJobsQueue.add('demo-user-cleanup', { userId }, {
                attempts: 3,
                backoff: {
                    type: 'exponential',
                    delay: 2000,
                },
                removeOnComplete: true,
                removeOnFail: false,
            });
        }
        return {
            message: 'Logged out successfully',
        };
    }
    getClientIp(req) {
        const forwardedFor = req.headers['x-forwarded-for'];
        if (forwardedFor) {
            const ips = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)
                .split(',')
                .map((ip) => ip.trim());
            return ips[0] || req.socket.remoteAddress || 'Unknown';
        }
        return req.ip || req.socket.remoteAddress || 'Unknown';
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('register'),
    (0, throttler_1.Throttle)({ default: { ttl: 3600000, limit: 3 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Register a new user' }),
    (0, swagger_1.ApiResponse)({ status: 201, description: 'User successfully registered' }),
    (0, swagger_1.ApiResponse)({ status: 409, description: 'Email already registered' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [register_dto_1.RegisterDto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "register", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('login'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 900000, limit: 3 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Login user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User successfully logged in' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Invalid credentials' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_dto_1.LoginDto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('demo-login'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 60000, limit: 5 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Login as demo user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Demo user successfully logged in' }),
    (0, swagger_1.ApiResponse)({ status: 503, description: 'Demo mode not available' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "demoLogin", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('refresh'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh access token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Token successfully refreshed' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Invalid refresh token' }),
    __param(0, (0, common_1.Req)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "refresh", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Get)('callback/google'),
    (0, swagger_1.ApiOperation)({ summary: 'Google OAuth callback' }),
    (0, swagger_1.ApiResponse)({ status: 302, description: 'Redirects to frontend with tokens' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid OAuth code' }),
    __param(0, (0, common_1.Query)('code')),
    __param(1, (0, common_1.Res)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "googleCallback", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('oauth/google'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Google OAuth login/register' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User authenticated via Google' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid OAuth code or configuration' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [google_oauth_dto_1.GoogleOAuthDto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "googleOAuthPost", null);
__decorate([
    (0, common_1.Post)('2fa/enable'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Enable 2FA for user account' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns QR code and secret for 2FA setup' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: '2FA already enabled' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "enable2FA", null);
__decorate([
    (0, common_1.Post)('2fa/verify-setup'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Verify 2FA setup with code from authenticator app' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: '2FA successfully enabled, returns backup codes' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: '2FA setup not initiated' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Invalid 2FA code or unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, verify_2fa_dto_1.Verify2FADto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verify2FASetup", null);
__decorate([
    (0, common_1.Post)('2fa/disable'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, block_demo_decorator_1.BlockDemo)(),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, swagger_1.ApiOperation)({ summary: 'Disable 2FA for user account' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: '2FA successfully disabled' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: '2FA not enabled' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Invalid 2FA code or unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)('id')),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, verify_2fa_dto_1.Verify2FADto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "disable2FA", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('login/2fa'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 900000, limit: 3 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Login with 2FA code' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User successfully logged in' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: '2FA not enabled for account' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Invalid credentials or 2FA code' }),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __param(2, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [login_2fa_dto_1.Login2FADto, Object, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login2FA", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('verify-email'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 3600000, limit: 5 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Verify email address with token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Email successfully verified' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid or expired verification token' }),
    __param(0, (0, common_1.Body)('token')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "verifyEmail", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('resend-verification'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 3600000, limit: 3 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Resend email verification' }),
    (0, swagger_1.ApiResponse)({
        status: 200,
        description: 'Verification email sent (if account exists and is unverified)',
    }),
    __param(0, (0, common_1.Body)('email')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "resendVerification", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('password/reset-request'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 3600000, limit: 3 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Request password reset' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Password reset email sent (if account exists)' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [password_reset_request_dto_1.PasswordResetRequestDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "requestPasswordReset", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('password/reset'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, throttler_1.Throttle)({ default: { ttl: 3600000, limit: 5 } }),
    (0, swagger_1.ApiOperation)({ summary: 'Reset password with token' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Password successfully reset' }),
    (0, swagger_1.ApiResponse)({ status: 400, description: 'Invalid or expired reset token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [password_reset_dto_1.PasswordResetDto]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "resetPassword", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get current user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'Returns current user data with allowed features' }),
    (0, swagger_1.ApiResponse)({ status: 401, description: 'Unauthorized' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "getCurrentUser", null);
__decorate([
    (0, common_1.Post)('logout'),
    (0, common_1.HttpCode)(common_1.HttpStatus.OK),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Logout user' }),
    (0, swagger_1.ApiResponse)({ status: 200, description: 'User successfully logged out' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Res)({ passthrough: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entities_1.User, Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "logout", null);
exports.AuthController = AuthController = AuthController_1 = __decorate([
    (0, swagger_1.ApiTags)('Authentication'),
    (0, common_1.Controller)('auth'),
    __param(1, (0, bull_1.InjectQueue)(auth_jobs_processor_1.AUTH_JOBS_QUEUE)),
    __metadata("design:paramtypes", [auth_service_1.AuthService, Object])
], AuthController);
//# sourceMappingURL=auth.controller.js.map