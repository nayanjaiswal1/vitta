import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { Cron, CronExpression } from '@nestjs/schedule';
import { User, Account, Transaction, Category, UserRole } from '@database/entities';
import { LessThan } from 'typeorm';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Login2FADto } from './dto/login-2fa.dto';
import { Verify2FADto } from './dto/verify-2fa.dto';
import { PasswordResetRequestDto } from './dto/password-reset-request.dto';
import { PasswordResetDto } from './dto/password-reset.dto';
import axios from 'axios';
import { Response } from 'express';
import { randomBytes, createHash } from 'crypto';
import { SessionsService } from '@modules/sessions/sessions.service';
import { MailService } from '@modules/mail/mail.service';
import { getTierFeatures, FeatureFlag } from '@common/config/subscription-config';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private sessionsService: SessionsService,
    private mailService: MailService,
  ) {}

  async register(registerDto: RegisterDto, userAgent?: string, ipAddress?: string) {
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Generate email verification token (32 random bytes = 256 bits of entropy)
    const verificationToken = randomBytes(32).toString('hex');
    const hashedVerificationToken = createHash('sha256').update(verificationToken).digest('hex');

    const user = this.userRepository.create({
      email: registerDto.email,
      password: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
      emailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      emailVerificationTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
    });

    await this.userRepository.save(user);

    // Send verification email
    try {
      await this.mailService.sendVerificationEmail(
        user.email,
        verificationToken,
        user.firstName,
      );
    } catch (error) {
      // Log error but don't fail the registration (user can resend verification later)
      this.logger.error(
        'Failed to send verification email',
        error instanceof Error ? error.stack : error,
      );
    }

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    // In development mode, return the verification URL for testing
    if (process.env.NODE_ENV !== 'production') {
      const verificationUrl = `${this.configService.get<string>('FRONTEND_URL')}/verify-email?token=${verificationToken}`;
      return {
        user: this.sanitizeUser(user),
        ...tokens,
        verificationToken, // DEV ONLY
        verificationUrl, // DEV ONLY
      };
    }

    return {
      user: this.sanitizeUser(user),
      ...tokens,
      message: 'Registration successful! Please check your email to verify your account.',
    };
  }

  async login(loginDto: LoginDto, userAgent?: string, ipAddress?: string) {
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if email is verified
    if (!user.emailVerified) {
      throw new UnauthorizedException(
        'Please verify your email address before logging in. Check your inbox for the verification link.',
      );
    }

    // Check if 2FA is enabled
    if (user.twoFactorEnabled) {
      return {
        requires2FA: true,
        message: 'Please provide your 2FA code',
      };
    }

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  async demoLogin(userAgent?: string, ipAddress?: string) {
    // OLD STATIC DEMO USER LOGIC REMOVED
    // We now create a fresh ephemeral user for every demo session
    // to handle concurrent users without data conflict.

    const timestamp = Date.now();
    const randomSuffix = Math.floor(Math.random() * 10000);
    const demoEmail = `demo_${timestamp}_${randomSuffix}@fms.app`;

    // Create ephemeral demo user
    const demoUser = this.userRepository.create({
      email: demoEmail,
      password: await bcrypt.hash('demo123', 10), // Standard password, though they won't need it
      firstName: 'Demo',
      lastName: 'User',
      isDemo: true, // This flag can be used for cleanup jobs later
      isActive: true,
      emailVerified: true,
      role: 'user', // Use string literal or enum if imported
      currency: 'USD',
      language: 'en',
      region: 'US',
      subscriptionTier: 'premium', // Give them premium to see all features
      lastLoginAt: new Date(),
    } as any) as unknown as User;

    await this.userRepository.save(demoUser);

    // Seed data for this specific user
    try {
      await this.seedDemoData(demoUser);
    } catch (error) {
      this.logger.error(`Failed to seed demo data for user ${demoUser.id}`, error);
      // We continue even if seeding fails, so they can at least log in
    }

    const tokens = await this.generateTokens(demoUser, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(demoUser),
      ...tokens,
    };
  }

  private async seedDemoData(user: User) {
    // 1. Create Categories (if no defaults exist, or just map to standard types)
    // We'll create a few custom ones to ensure they appear
    const categories = [];
    const catData = [
      { name: 'Salary', type: 'income', icon: 'wallet', color: '#10B981' },
      { name: 'Housing', type: 'expense', icon: 'home', color: '#F59E0B' },
      { name: 'Food & Dining', type: 'expense', icon: 'utensils', color: '#EF4444' },
      { name: 'Transportation', type: 'expense', icon: 'car', color: '#3B82F6' },
      { name: 'Shopping', type: 'expense', icon: 'shopping-bag', color: '#8B5CF6' },
    ];

    for (const cat of catData) {
      const category = this.categoryRepository.create({
        ...cat,
        user, // Link to this user
        userId: user.id,
      } as any);
      categories.push(await this.categoryRepository.save(category));
    }

    const salaryCat = categories.find((c) => c.name === 'Salary');
    const foodCat = categories.find((c) => c.name === 'Food & Dining');
    const housingCat = categories.find((c) => c.name === 'Housing');

    // 2. Create Accounts
    const checkingAccount = this.accountRepository.create({
      name: 'Main Checking',
      type: 'bank', // AccountType.BANK
      balance: 15450.5,
      currency: 'USD',
      color: '#3B82F6',
      icon: 'landmark',
      user,
      userId: user.id,
      isActive: true, // removed item_type
    } as any);

    const savingsAccount = this.accountRepository.create({
      name: 'Emergency Fund',
      type: 'bank', // AccountType.BANK
      balance: 25000.0,
      currency: 'USD',
      color: '#10B981',
      icon: 'piggy-bank',
      user,
      userId: user.id,
      isActive: true,
    } as any);

    // Save accounts individually to avoid array inference issues
    const savedChecking = await this.accountRepository.save(checkingAccount);
    const savedSavings = await this.accountRepository.save(savingsAccount);
    const mainAccount = savedChecking;

    // 3. Create Recent Transactions
    const today = new Date();
    const transactions = [
      {
        description: 'Monthly Salary',
        amount: 5200.0,
        type: 'income',
        date: new Date(today.getFullYear(), today.getMonth(), 1), // 1st of month
        category: salaryCat,
        account: mainAccount,
      },
      {
        description: 'Rent Payment',
        amount: -1800.0,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 2),
        category: housingCat,
        account: mainAccount,
      },
      {
        description: 'Grocery Store',
        amount: -145.32,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 5),
        category: foodCat,
        account: mainAccount,
      },
      {
        description: 'Uber Ride',
        amount: -24.5,
        type: 'expense',
        date: new Date(today.getFullYear(), today.getMonth(), 6),
        category: categories.find((c) => c.name === 'Transportation'),
        account: mainAccount,
      },
    ];

    for (const tx of transactions) {
      await this.transactionRepository.save(
        this.transactionRepository.create({
          ...tx,
          user,
          userId: user.id,
          source: 'manual',
          currency: 'USD',
          sourceType: 'manual', // Fix enum logic if needed, treating string as safe for now with cast
        } as any),
      );
    }
  }

  async refreshToken(refreshToken: string) {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      const user = await this.userRepository.findOne({
        where: { id: payload.sub },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Get the session associated with this refresh token
      const session = await this.sessionsService.getSessionByRefreshToken(refreshToken);

      if (!session) {
        throw new UnauthorizedException('Session not found or expired');
      }

      // Generate new tokens with the existing session
      const newRefreshTokenPayload = { sub: user.id, email: user.email };
      const newRefreshToken = this.jwtService.sign(newRefreshTokenPayload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
      });

      // Update the session with the new refresh token
      await this.sessionsService.updateSessionRefreshToken(session.id, newRefreshToken);

      // Include sessionId in access token payload
      const accessTokenPayload = {
        sub: user.id,
        email: user.email,
        sessionId: session.id,
      };

      const accessToken = this.jwtService.sign(accessTokenPayload, {
        secret: this.configService.get<string>('jwt.secret'),
        expiresIn: this.configService.get<string>('jwt.expiresIn'),
      });

      return {
        accessToken,
        refreshToken: newRefreshToken,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async validateUser(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id: userId, isActive: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return user;
  }

  async googleOAuth(code: string, userAgent?: string, ipAddress?: string) {
    try {
      // Validate OAuth configuration
      const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
      const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
      const redirectUri = this.configService.get<string>('GOOGLE_REDIRECT_URI');

      if (!clientId || !clientSecret || !redirectUri) {
        this.logger.error('Google OAuth configuration missing', {
          hasClientId: !!clientId,
          hasClientSecret: !!clientSecret,
          hasRedirectUri: !!redirectUri,
        });
        throw new InternalServerErrorException('Google OAuth is not properly configured');
      }

      // Exchange code for access token
      const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      });

      const { access_token } = tokenResponse.data;

      // Get user info from Google
      const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      const { email, name, given_name, family_name, picture } = userInfoResponse.data;

      if (!email) {
        this.logger.error('Google OAuth returned no email', { userInfo: userInfoResponse.data });
        throw new BadRequestException('Unable to retrieve email from Google');
      }

      // Check if user exists
      let user = await this.userRepository.findOne({ where: { email } });

      if (!user) {
        // Register new user with secure random password
        const crypto = await import('crypto');
        const randomPassword = crypto.randomBytes(32).toString('hex');

        user = this.userRepository.create({
          email,
          firstName: given_name || name?.split(' ')[0] || '',
          lastName: family_name || name?.split(' ').slice(1).join(' ') || '',
          password: await bcrypt.hash(randomPassword, 10),
          emailVerified: true, // Google-verified email
        });

        await this.userRepository.save(user);

        this.logger.log('New user registered via Google OAuth', {
          userId: user.id,
          email: user.email
        });
      } else {
        // Update last login and profile picture if available
        user.lastLoginAt = new Date();

        // If user doesn't have emailVerified set, mark it as verified since Google confirmed it
        if (!user.emailVerified) {
          user.emailVerified = true;
          this.logger.log('Email verified via Google OAuth', { userId: user.id });
        }

        await this.userRepository.save(user);
      }

      const tokens = await this.generateTokens(user, userAgent, ipAddress);

      return {
        user: this.sanitizeUser(user),
        ...tokens,
      };
    } catch (error: any) {
      // Log detailed error for debugging
      this.logger.error('Google OAuth failed', {
        error: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: {
          url: error.config?.url,
          hasCode: !!code,
          codePreview: code ? `${code.substring(0, 10)}...` : 'none',
        },
      });

      // Return sanitized error to client
      if (error instanceof BadRequestException || error instanceof InternalServerErrorException) {
        throw error;
      }

      // Handle specific OAuth errors
      if (error.response?.status === 400) {
        const googleError = error.response?.data?.error;

        if (googleError === 'invalid_grant') {
          throw new BadRequestException('Authorization code has expired or has already been used. Please try signing in again.');
        }

        if (googleError === 'redirect_uri_mismatch') {
          this.logger.error('OAuth redirect_uri mismatch - check Google Console configuration');
          throw new BadRequestException('OAuth configuration error. Please contact support.');
        }
      }

      const errorMessage = error.response?.data?.error_description ||
                          error.response?.data?.error ||
                          'Google authentication failed';

      throw new BadRequestException(errorMessage);
    }
  }

  async handleGoogleCallback(code: string, res: Response) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const isProduction = process.env.NODE_ENV === 'production';

    try {
      if (!code) {
        throw new BadRequestException('Authorization code is required');
      }

      const result = await this.googleOAuth(code);

      // Set httpOnly cookies with secure settings
      const cookieOptions = {
        httpOnly: true,
        secure: isProduction,
        sameSite: (isProduction ? 'strict' : 'lax') as 'strict' | 'lax',
        path: '/',
      };

      res.cookie('accessToken', result.accessToken, {
        ...cookieOptions,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.cookie('refreshToken', result.refreshToken, {
        ...cookieOptions,
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      // Redirect to frontend with success (no sensitive data in URL)
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'true');

      this.logger.log('Google OAuth callback successful', {
        userId: result.user.id,
        email: result.user.email,
      });

      return res.redirect(redirectUrl.toString());
    } catch (error: any) {
      this.logger.error('Google OAuth callback failed', {
        error: error.message,
        stack: error.stack,
      });

      // Redirect to frontend with generic error (no sensitive details)
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'false');
      redirectUrl.searchParams.set('error', 'Authentication failed. Please try again.');

      return res.redirect(redirectUrl.toString());
    }
  }

  private async generateTokens(user: User, userAgent?: string, ipAddress?: string) {
    // Generate refresh token first
    const refreshTokenPayload = { sub: user.id, email: user.email };
    const refreshToken = this.jwtService.sign(refreshTokenPayload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiresIn'),
    });

    // Create session if userAgent and ipAddress are provided
    let sessionId: string | undefined;
    if (userAgent && ipAddress) {
      const session = await this.sessionsService.createSession(
        user.id,
        userAgent,
        ipAddress,
        refreshToken,
      );
      sessionId = session.id;
    }

    // Include sessionId in access token payload
    const accessTokenPayload = {
      sub: user.id,
      email: user.email,
      ...(sessionId && { sessionId }),
    };

    const accessToken = this.jwtService.sign(accessTokenPayload, {
      secret: this.configService.get<string>('jwt.secret'),
      expiresIn: this.configService.get<string>('jwt.expiresIn'),
    });

    // Store refresh token on user (for backward compatibility)
    user.refreshToken = refreshToken;
    await this.userRepository.save(user);

    return {
      accessToken,
      refreshToken,
      ...(sessionId && { sessionId }),
    };
  }

  private sanitizeUser(user: User) {
    // Use formatUserWithFeatures to include allowed features
    return this.formatUserWithFeatures(user);
  }

  // ==================== 2FA Methods ====================

  async enable2FA(userId: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled');
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `FMS (${user.email})`,
      length: 32,
    });

    // Save secret temporarily (will be confirmed after verification)
    user.twoFactorSecret = secret.base32;
    await this.userRepository.save(user);

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    return {
      secret: secret.base32,
      qrCode: qrCodeUrl,
      message: 'Scan this QR code with your authenticator app and verify with a code',
    };
  }

  async verify2FASetup(userId: string, verify2FADto: Verify2FADto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorSecret) {
      throw new BadRequestException('2FA setup not initiated');
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: verify2FADto.code,
      window: 2, // Allow 2 time steps before and after
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    // Generate and hash backup codes
    const backupCodes = this.generateBackupCodes();
    const hashedCodes = await Promise.all(backupCodes.map((code) => bcrypt.hash(code, 10)));

    // Enable 2FA and save backup codes
    user.twoFactorEnabled = true;
    user.twoFactorBackupCodes = hashedCodes;
    await this.userRepository.save(user);

    return {
      message: '2FA successfully enabled. Save these backup codes in a safe place.',
      backupCodes, // Show unhashed codes to user (only this once!)
    };
  }

  async disable2FA(userId: string, verify2FADto: Verify2FADto) {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled');
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: verify2FADto.code,
      window: 2,
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    // Disable 2FA
    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    user.twoFactorBackupCodes = null;
    await this.userRepository.save(user);

    return {
      message: '2FA successfully disabled',
    };
  }

  async login2FA(login2FADto: Login2FADto, userAgent?: string, ipAddress?: string) {
    const user = await this.userRepository.findOne({
      where: { email: login2FADto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    const isPasswordValid = await bcrypt.compare(login2FADto.password, user.password);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled for this account');
    }

    // Verify 2FA code
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token: login2FADto.twoFactorCode,
      window: 2,
    });

    if (!verified) {
      throw new UnauthorizedException('Invalid 2FA code');
    }

    user.lastLoginAt = new Date();
    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
    };
  }

  private generateBackupCodes(): string[] {
    const codes = [];
    for (let i = 0; i < 10; i++) {
      codes.push(randomBytes(4).toString('hex').toUpperCase());
    }
    return codes;
  }

  // ==================== Email Verification Methods ====================

  async verifyEmail(token: string) {
    // Hash the provided token to query directly
    const hashedToken = createHash('sha256').update(token).digest('hex');

    // Find user with matching token
    const user = await this.userRepository.findOne({
      where: {
        emailVerificationToken: hashedToken,
      },
    });

    // Check if user exists and token is not expired
    if (
      !user ||
      !user.emailVerificationTokenExpiry ||
      user.emailVerificationTokenExpiry < new Date()
    ) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    // Verify the email
    user.emailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationTokenExpiry = null;
    await this.userRepository.save(user);

    return {
      message: 'Email successfully verified! You can now log in.',
    };
  }

  async resendVerificationEmail(email: string) {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    // Don't reveal if email exists or not (security best practice)
    if (!user) {
      return {
        message: 'If an account with that email exists and is unverified, a verification email has been sent',
      };
    }

    // If already verified, don't send email
    if (user.emailVerified) {
      return {
        message: 'If an account with that email exists and is unverified, a verification email has been sent',
      };
    }

    // Generate new verification token
    const verificationToken = randomBytes(32).toString('hex');
    const hashedToken = createHash('sha256').update(verificationToken).digest('hex');

    user.emailVerificationToken = hashedToken;
    user.emailVerificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    await this.userRepository.save(user);

    // Send verification email
    try {
      await this.mailService.sendVerificationEmail(user.email, verificationToken, user.firstName);
    } catch (error) {
      // Log error but don't fail the request (for security, don't reveal if email sending failed)
      this.logger.error(
        'Failed to send verification email',
        error instanceof Error ? error.stack : error,
      );
    }

    // In development mode, return the verification URL for testing
    if (process.env.NODE_ENV !== 'production') {
      const verificationUrl = `${this.configService.get<string>('FRONTEND_URL')}/verify-email?token=${verificationToken}`;
      return {
        message: 'If an account with that email exists and is unverified, a verification email has been sent',
        verificationToken, // DEV ONLY
        verificationUrl, // DEV ONLY
      };
    }

    return {
      message: 'If an account with that email exists and is unverified, a verification email has been sent',
    };
  }

  // ==================== Password Reset Methods ====================

  async requestPasswordReset(passwordResetRequestDto: PasswordResetRequestDto) {
    const user = await this.userRepository.findOne({
      where: { email: passwordResetRequestDto.email },
    });

    // Don't reveal if email exists or not (security best practice)
    if (!user) {
      return {
        message: 'If an account with that email exists, a password reset link has been sent',
      };
    }

    // Generate reset token (32 random bytes = 256 bits of entropy)
    const resetToken = randomBytes(32).toString('hex');

    // Use SHA-256 instead of bcrypt for deterministic hashing (allows direct DB queries)
    // This is secure because the token itself has high entropy (256 bits)
    const hashedToken = createHash('sha256').update(resetToken).digest('hex');

    user.passwordResetToken = hashedToken;
    user.passwordResetExpiry = new Date(Date.now() + 3600000); // 1 hour from now
    await this.userRepository.save(user);

    // Send password reset email
    try {
      await this.mailService.sendPasswordResetEmail(user.email, resetToken, user.firstName);
    } catch (error) {
      // Log error but don't fail the request (for security, don't reveal if email sending failed)
      this.logger.error(
        'Failed to send password reset email',
        error instanceof Error ? error.stack : error,
      );
    }

    // In development mode, return the reset URL for testing
    if (process.env.NODE_ENV !== 'production') {
      const resetUrl = `${this.configService.get<string>('FRONTEND_URL')}/reset-password?token=${resetToken}`;
      return {
        message: 'If an account with that email exists, a password reset link has been sent',
        resetToken, // DEV ONLY
        resetUrl, // DEV ONLY
      };
    }

    return {
      message: 'If an account with that email exists, a password reset link has been sent',
    };
  }

  async resetPassword(passwordResetDto: PasswordResetDto) {
    // Hash the provided token to query directly (prevents timing attacks)
    const hashedToken = createHash('sha256').update(passwordResetDto.token).digest('hex');

    // Direct O(1) query instead of O(n) loop - prevents timing attack
    const matchedUser = await this.userRepository.findOne({
      where: {
        passwordResetToken: hashedToken,
      },
    });

    // Check if user exists and token is not expired
    if (
      !matchedUser ||
      !matchedUser.passwordResetExpiry ||
      matchedUser.passwordResetExpiry < new Date()
    ) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(passwordResetDto.newPassword, 10);

    // Update password and clear reset token
    matchedUser.password = hashedPassword;
    matchedUser.passwordResetToken = null;
    matchedUser.passwordResetExpiry = null;
    await this.userRepository.save(matchedUser);

    return {
      message: 'Password successfully reset',
    };
  }

  // ==================== User Data Formatting ====================

  /**
   * Format user data with allowed features
   */
  formatUserWithFeatures(user: User) {
    // Get allowed features based on subscription tier
    // Admin users get all features
    let allowedFeatures: FeatureFlag[];
    if (user.role === UserRole.ADMIN) {
      // Admin gets all features
      allowedFeatures = Object.values(FeatureFlag);
    } else {
      // Regular users get features based on their subscription tier
      allowedFeatures = getTierFeatures(user.subscriptionTier);
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      subscriptionTier: user.subscriptionTier,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
      allowedFeatures,
    };
  }

  // ==================== Session Management Methods ====================

  /**
   * Revoke a session (called during logout)
   */
  async revokeSession(sessionId: string, userId: string): Promise<void> {
    await this.sessionsService.revokeSession(sessionId, userId);
  }

  // ==================== Scheduled Maintenance ====================

  @Cron(CronExpression.EVERY_HOUR)
  async cleanupDemoUsers() {
    this.logger.log('Running demo user cleanup...');
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    try {
      const result = await this.userRepository.delete({
        isDemo: true,
        createdAt: LessThan(oneDayAgo),
      });

      if (result.affected && result.affected > 0) {
        this.logger.log(`Cleaned up ${result.affected} expired demo users`);
      }
    } catch (error) {
      this.logger.error('Failed to cleanup demo users', error);
    }
  }
}
