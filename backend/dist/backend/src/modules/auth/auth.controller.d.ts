import { Response, Request } from 'express';
import { Queue } from 'bull';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Login2FADto } from './dto/login-2fa.dto';
import { Verify2FADto } from './dto/verify-2fa.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import { PasswordResetDto } from './dto/password-reset.dto';
import { GoogleOAuthDto } from './dto/google-oauth.dto';
import { User } from '@database/entities';
export declare class AuthController {
    private readonly authService;
    private readonly authJobsQueue;
    private readonly logger;
    constructor(authService: AuthService, authJobsQueue: Queue);
    private setAuthCookies;
    private clearAuthCookies;
    register(registerDto: RegisterDto, req: Request, res: Response): Promise<{
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
    }>;
    login(loginDto: LoginDto, req: Request, res: Response): Promise<{
        requires2FA: boolean;
        message: string;
    } | {
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
        requires2FA?: undefined;
        message?: undefined;
    } | {
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
    }>;
    demoLogin(req: Request, res: Response): Promise<{
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
        message: string;
    }>;
    refresh(req: Request, res: Response): Promise<{
        message: string;
    }>;
    googleCallback(code: string, res: Response): Promise<void>;
    googleOAuthPost(googleOAuthDto: GoogleOAuthDto, req: Request, res: Response): Promise<{
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
        accessToken?: undefined;
        refreshToken?: undefined;
    } | {
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
        accessToken: string;
        refreshToken: string;
    }>;
    enable2FA(userId: string): Promise<{
        secret: string;
        qrCode: string;
        message: string;
    }>;
    verify2FASetup(userId: string, verify2FADto: Verify2FADto): Promise<{
        message: string;
        backupCodes: string[];
    }>;
    disable2FA(userId: string, verify2FADto: Verify2FADto): Promise<{
        message: string;
    }>;
    login2FA(login2FADto: Login2FADto, req: Request, res: Response): Promise<{
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: import("../../common/config/subscription-config").FeatureFlag[];
        };
    }>;
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    resendVerification(email: string): Promise<{
        message: string;
    }>;
    requestPasswordReset(passwordResetRequestDto: PasswordResetRequestDto): Promise<{
        message: string;
    }>;
    resetPassword(passwordResetDto: PasswordResetDto): Promise<{
        message: string;
    }>;
    getCurrentUser(user: User): Promise<{
        user: User;
    }>;
    logout(user: User, res: Response): Promise<{
        message: string;
    }>;
    private getClientIp;
}
