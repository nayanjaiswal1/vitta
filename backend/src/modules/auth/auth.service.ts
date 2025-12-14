import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import { User } from '@database/entities';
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

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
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

    const user = this.userRepository.create({
      email: registerDto.email,
      password: hashedPassword,
      firstName: registerDto.firstName,
      lastName: registerDto.lastName,
    });

    await this.userRepository.save(user);

    const tokens = await this.generateTokens(user, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(user),
      ...tokens,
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
    const demoUser = await this.userRepository.findOne({
      where: { email: 'demo@fms.app', isDemo: true },
    });

    if (!demoUser) {
      throw new NotFoundException('Demo account not available. Please contact support.');
    }

    if (!demoUser.isActive) {
      throw new UnauthorizedException('Demo account is currently inactive');
    }

    demoUser.lastLoginAt = new Date();
    await this.userRepository.save(demoUser);

    const tokens = await this.generateTokens(demoUser, userAgent, ipAddress);

    return {
      user: this.sanitizeUser(demoUser),
      ...tokens,
    };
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
      // Exchange code for access token
      const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
        code,
        client_id: this.configService.get<string>('GOOGLE_CLIENT_ID'),
        client_secret: this.configService.get<string>('GOOGLE_CLIENT_SECRET'),
        redirect_uri: this.configService.get<string>('GOOGLE_REDIRECT_URI'),
        grant_type: 'authorization_code',
      });

      const { access_token } = tokenResponse.data;

      // Get user info from Google
      const userInfoResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      const { email, name, given_name, family_name, picture } = userInfoResponse.data;

      // Check if user exists
      let user = await this.userRepository.findOne({ where: { email } });

      if (!user) {
        // Register new user
        user = this.userRepository.create({
          email,
          firstName: given_name || name?.split(' ')[0] || '',
          lastName: family_name || name?.split(' ').slice(1).join(' ') || '',
          password: await bcrypt.hash(Math.random().toString(36), 10), // Random password for OAuth users
          // avatar: picture, // Avatar field not yet implemented
          emailVerified: true, // Google-verified email
        });

        await this.userRepository.save(user);
      } else {
        // Update last login
        user.lastLoginAt = new Date();
        // if (picture && !user.avatar) {
        //   user.avatar = picture;
        // }
        await this.userRepository.save(user);
      }

      const tokens = await this.generateTokens(user, userAgent, ipAddress);

      return {
        user: this.sanitizeUser(user),
        ...tokens,
      };
    } catch (error: any) {
      throw new BadRequestException(
        error.response?.data?.error_description || 'Google OAuth failed',
      );
    }
  }

  async handleGoogleCallback(code: string, res: Response) {
    try {
      const result = await this.googleOAuth(code);
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';

      // Set httpOnly cookies
      const isProduction = process.env.NODE_ENV === 'production';

      res.cookie('accessToken', result.accessToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'strict' : 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days (matches JWT_EXPIRATION)
        path: '/',
      });

      res.cookie('refreshToken', result.refreshToken, {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? 'strict' : 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days (matches JWT_REFRESH_EXPIRATION)
        path: '/',
      });

      // Redirect to frontend with success message (no tokens in URL)
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'true');

      return res.redirect(redirectUrl.toString());
    } catch (error: any) {
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';

      // Redirect to frontend with error
      const redirectUrl = new URL(frontendUrl);
      redirectUrl.pathname = '/auth/callback/google';
      redirectUrl.searchParams.set('success', 'false');
      redirectUrl.searchParams.set('error', error.message || 'Authentication failed');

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
    const { password, refreshToken, ...sanitized } = user;
    return sanitized;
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
      this.logger.error('Failed to send password reset email', error instanceof Error ? error.stack : error);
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

  // ==================== Session Management Methods ====================

  /**
   * Revoke a session (called during logout)
   */
  async revokeSession(sessionId: string, userId: string): Promise<void> {
    await this.sessionsService.revokeSession(sessionId, userId);
  }
}
