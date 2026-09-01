import { Repository, DataSource } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { User, Account, Transaction, Category, UserRole, Budget, InvestmentLot, Tag, Reminder, Notification, OAuthConnection, PhoneVerification, TwoFactorBackupCode } from '@database/entities';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Login2FADto } from './dto/login-2fa.dto';
import { Verify2FADto } from './dto/verify-2fa.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import { PasswordResetDto } from './dto/password-reset.dto';
import { Response } from 'express';
import { SessionsService } from '@modules/sessions/sessions.service';
import { MailService } from '@modules/mail/mail.service';
import { SmsService } from '@modules/sms/sms.service';
import { FeatureFlag } from '@common/config/subscription-config';
import { SendPhoneVerificationDto, VerifyPhoneCodeDto, PhoneLoginDto, PhoneRegisterDto } from './dto/phone.dto';
export declare class AuthService {
    private dataSource;
    private userRepository;
    private accountRepository;
    private categoryRepository;
    private transactionRepository;
    private budgetRepository;
    private investmentRepository;
    private tagRepository;
    private reminderRepository;
    private notificationRepository;
    private oauthConnectionRepository;
    private phoneVerificationRepository;
    private twoFactorBackupCodeRepository;
    private jwtService;
    private configService;
    private sessionsService;
    private mailService;
    private smsService;
    private readonly logger;
    constructor(dataSource: DataSource, userRepository: Repository<User>, accountRepository: Repository<Account>, categoryRepository: Repository<Category>, transactionRepository: Repository<Transaction>, budgetRepository: Repository<Budget>, investmentRepository: Repository<InvestmentLot>, tagRepository: Repository<Tag>, reminderRepository: Repository<Reminder>, notificationRepository: Repository<Notification>, oauthConnectionRepository: Repository<OAuthConnection>, phoneVerificationRepository: Repository<PhoneVerification>, twoFactorBackupCodeRepository: Repository<TwoFactorBackupCode>, jwtService: JwtService, configService: ConfigService, sessionsService: SessionsService, mailService: MailService, smsService: SmsService);
    private cleanupDemoUserData;
    cleanupExpiredDemoUsers(): Promise<void>;
    register(registerDto: RegisterDto, userAgent?: string, ipAddress?: string): Promise<{
        message: string;
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    login(loginDto: LoginDto, userAgent?: string, ipAddress?: string): Promise<{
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
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
        requires2FA?: undefined;
        message?: undefined;
    }>;
    demoLogin(userAgent?: string, ipAddress?: string): Promise<{
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    private seedDemoData;
    refreshToken(refreshToken: string): Promise<{
        accessToken: string;
        refreshToken: string;
    }>;
    private validateOAuthState;
    private storeOAuthConnection;
    googleOAuth(code: string, state?: string, userAgent?: string, ipAddress?: string, redirectUri?: string): Promise<{
        googleRefreshToken: any;
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    handleGoogleCallback(code: string, res: Response): Promise<void>;
    private generateTokens;
    private sanitizeUser;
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
    login2FA(login2FADto: Login2FADto, userAgent?: string, ipAddress?: string): Promise<{
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    private generateBackupCodes;
    verifyEmail(token: string): Promise<{
        message: string;
    }>;
    resendVerificationEmail(email: string): Promise<{
        message: string;
    }>;
    requestPasswordReset(passwordResetRequestDto: PasswordResetRequestDto): Promise<{
        message: string;
    }>;
    resetPassword(passwordResetDto: PasswordResetDto): Promise<{
        message: string;
    }>;
    formatUserWithFeatures(user: User): {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        role: UserRole;
        subscriptionTier: string;
        emailVerified: boolean;
        isActive: boolean;
        allowedFeatures: FeatureFlag[];
    };
    revokeSession(sessionId: string, userId: string): Promise<void>;
    deleteDemoUser(userId: string): Promise<void>;
    cleanupDemoUsers(): Promise<void>;
    private generateOtpCode;
    sendPhoneVerificationCode(sendPhoneDto: SendPhoneVerificationDto): Promise<{
        message: string;
        expiresIn: number;
    }>;
    verifyPhoneCode(verifyPhoneDto: VerifyPhoneCodeDto): Promise<{
        message: string;
        verified: boolean;
    }>;
    phoneLogin(phoneLoginDto: PhoneLoginDto, userAgent?: string, ipAddress?: string): Promise<{
        isNewUser: boolean;
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    phoneRegister(phoneRegisterDto: PhoneRegisterDto, userAgent?: string, ipAddress?: string): Promise<{
        message: string;
        sessionId: string;
        accessToken: string;
        refreshToken: string;
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            role: UserRole;
            subscriptionTier: string;
            emailVerified: boolean;
            isActive: boolean;
            allowedFeatures: FeatureFlag[];
        };
    }>;
    requestPhoneLoginCode(phone: string): Promise<{
        message: string;
        expiresIn: number;
    }>;
    enablePhone2FA(userId: string, phone: string): Promise<{
        message: string;
    }>;
}
