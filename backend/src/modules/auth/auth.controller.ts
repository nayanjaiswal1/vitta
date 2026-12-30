import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  Query,
  Res,
  UseGuards,
  Req,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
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
import { Public } from '@common/decorators/public.decorator';
import { BlockDemo } from '@common/decorators/block-demo.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { User } from '@database/entities';
import { COOKIE_EXPIRY } from '@shared/constants/index';
import { InjectQueue } from '@nestjs/bull';
import { AUTH_JOBS_QUEUE, DemoUserCleanupJob } from './auth-jobs.processor';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private readonly authService: AuthService,
    @InjectQueue(AUTH_JOBS_QUEUE)
    private readonly authJobsQueue: Queue,
  ) {}

  private setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
    const isProduction = process.env.NODE_ENV === 'production';

    // Frontend and backend are deployed as separate cross-site origins (e.g. two
    // separate services), so the cookie must be SameSite=None to be sent on API
    // requests at all. None requires Secure, which is only valid over HTTPS.
    const sameSite: 'none' | 'lax' = isProduction ? 'none' : 'lax';

    // Set access token cookie (aligned with JWT_EXPIRATION in .env - 7 days)
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: isProduction, // Only use secure in production (HTTPS)
      sameSite,
      maxAge: COOKIE_EXPIRY.ACCESS_TOKEN,
      path: '/',
    });

    // Set refresh token cookie (aligned with JWT_REFRESH_EXPIRATION in .env - 30 days)
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite,
      maxAge: COOKIE_EXPIRY.REFRESH_TOKEN,
      path: '/',
    });
  }

  private clearAuthCookies(res: Response): void {
    const isProduction = process.env.NODE_ENV === 'production';
    const sameSite: 'none' | 'lax' = isProduction ? 'none' : 'lax';

    // Clear cookies with the same options used when setting them
    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: isProduction,
      sameSite,
      path: '/',
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: isProduction,
      sameSite,
      path: '/',
    });
  }

  @Public()
  @Post('register')
  @Throttle({ default: { ttl: 3600000, limit: 3 } }) // 3 attempts per hour
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({ status: 201, description: 'User successfully registered' })
  @ApiResponse({ status: 409, description: 'Email already registered' })
  async register(
    @Body() registerDto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ipAddress = this.getClientIp(req);
    const result = await this.authService.register(registerDto, userAgent, ipAddress);

    // Set httpOnly cookies for tokens
    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    // Return user data without tokens
    return {
      user: result.user,
    };
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900000, limit: 3 } }) // 3 attempts per 15 minutes
  @ApiOperation({ summary: 'Login user' })
  @ApiResponse({ status: 200, description: 'User successfully logged in' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ipAddress = this.getClientIp(req);
    const result = await this.authService.login(loginDto, userAgent, ipAddress);

    // Handle 2FA case
    if ('requires2FA' in result && result.requires2FA) {
      return result;
    }

    // Set httpOnly cookies for tokens
    if ('accessToken' in result && 'refreshToken' in result) {
      this.setAuthCookies(res, result.accessToken, result.refreshToken);
    }

    // Return user data without tokens
    return {
      user: 'user' in result ? result.user : undefined,
    };
  }

  @Public()
  @Post('demo-login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 5 } }) // 5 demo logins per minute per IP
  @ApiOperation({ summary: 'Login as demo user' })
  @ApiResponse({ status: 200, description: 'Demo user successfully logged in' })
  @ApiResponse({ status: 503, description: 'Demo mode not available' })
  async demoLogin(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
    const result = await this.authService.demoLogin(userAgent, ipAddress);

    // Set httpOnly cookies for tokens
    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    // Return user data without tokens
    return {
      user: result.user,
      message: 'Logged in as demo user. Some features are restricted.',
    };
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({ status: 200, description: 'Token successfully refreshed' })
  @ApiResponse({ status: 401, description: 'Invalid refresh token' })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    // Get refresh token from cookie
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedException('No refresh token provided');
    }

    const result = await this.authService.refreshToken(refreshToken);

    // Set new httpOnly cookies
    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    return {
      message: 'Token refreshed successfully',
    };
  }

  @Public()
  @Get('callback/google')
  @ApiOperation({ summary: 'Google OAuth callback' })
  @ApiResponse({ status: 302, description: 'Redirects to frontend with tokens' })
  @ApiResponse({ status: 400, description: 'Invalid OAuth code' })
  async googleCallback(@Query('code') code: string, @Res() res: Response) {
    return this.authService.handleGoogleCallback(code, res);
  }

  @Public()
  @Post('oauth/google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Google OAuth login/register' })
  @ApiResponse({ status: 200, description: 'User authenticated via Google' })
  @ApiResponse({ status: 400, description: 'Invalid OAuth code or configuration' })
  async googleOAuthPost(
    @Body() googleOAuthDto: GoogleOAuthDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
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

    const result = await this.authService.googleOAuth(
      googleOAuthDto.code,
      googleOAuthDto.state,
      userAgent,
      ipAddress,
      googleOAuthDto.redirectUri,
    );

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

  // ==================== 2FA Endpoints ====================

  @Post('2fa/enable')
  @UseGuards(JwtAuthGuard)
  @BlockDemo()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable 2FA for user account' })
  @ApiResponse({ status: 200, description: 'Returns QR code and secret for 2FA setup' })
  @ApiResponse({ status: 400, description: '2FA already enabled' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async enable2FA(@CurrentUser('id') userId: string) {
    return this.authService.enable2FA(userId);
  }

  @Post('2fa/verify-setup')
  @UseGuards(JwtAuthGuard)
  @BlockDemo()
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify 2FA setup with code from authenticator app' })
  @ApiResponse({ status: 200, description: '2FA successfully enabled, returns backup codes' })
  @ApiResponse({ status: 400, description: '2FA setup not initiated' })
  @ApiResponse({ status: 401, description: 'Invalid 2FA code or unauthorized' })
  async verify2FASetup(@CurrentUser('id') userId: string, @Body() verify2FADto: Verify2FADto) {
    return this.authService.verify2FASetup(userId, verify2FADto);
  }

  @Post('2fa/disable')
  @UseGuards(JwtAuthGuard)
  @BlockDemo()
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Disable 2FA for user account' })
  @ApiResponse({ status: 200, description: '2FA successfully disabled' })
  @ApiResponse({ status: 400, description: '2FA not enabled' })
  @ApiResponse({ status: 401, description: 'Invalid 2FA code or unauthorized' })
  async disable2FA(@CurrentUser('id') userId: string, @Body() verify2FADto: Verify2FADto) {
    return this.authService.disable2FA(userId, verify2FADto);
  }

  @Public()
  @Post('login/2fa')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 900000, limit: 3 } }) // 3 attempts per 15 minutes
  @ApiOperation({ summary: 'Login with 2FA code' })
  @ApiResponse({ status: 200, description: 'User successfully logged in' })
  @ApiResponse({ status: 400, description: '2FA not enabled for account' })
  @ApiResponse({ status: 401, description: 'Invalid credentials or 2FA code' })
  async login2FA(
    @Body() login2FADto: Login2FADto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const ipAddress = req.ip || req.connection.remoteAddress || 'Unknown';
    const result = await this.authService.login2FA(login2FADto, userAgent, ipAddress);

    // Set httpOnly cookies for tokens
    this.setAuthCookies(res, result.accessToken, result.refreshToken);

    // Return user data without tokens
    return {
      user: result.user,
    };
  }

  // ==================== Email Verification Endpoints ====================

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 3600000, limit: 5 } }) // 5 attempts per hour
  @ApiOperation({ summary: 'Verify email address with token' })
  @ApiResponse({ status: 200, description: 'Email successfully verified' })
  @ApiResponse({ status: 400, description: 'Invalid or expired verification token' })
  async verifyEmail(@Body('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  @Public()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 3600000, limit: 3 } }) // 3 attempts per hour
  @ApiOperation({ summary: 'Resend email verification' })
  @ApiResponse({
    status: 200,
    description: 'Verification email sent (if account exists and is unverified)',
  })
  async resendVerification(@Body('email') email: string) {
    return this.authService.resendVerificationEmail(email);
  }

  // ==================== Password Reset Endpoints ====================

  @Public()
  @Post('password/reset-request')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 3600000, limit: 3 } }) // 3 attempts per hour
  @ApiOperation({ summary: 'Request password reset' })
  @ApiResponse({ status: 200, description: 'Password reset email sent (if account exists)' })
  async requestPasswordReset(@Body() passwordResetRequestDto: PasswordResetRequestDto) {
    return this.authService.requestPasswordReset(passwordResetRequestDto);
  }

  @Public()
  @Post('password/reset')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 3600000, limit: 5 } }) // 5 attempts per hour
  @ApiOperation({ summary: 'Reset password with token' })
  @ApiResponse({ status: 200, description: 'Password successfully reset' })
  @ApiResponse({ status: 400, description: 'Invalid or expired reset token' })
  async resetPassword(@Body() passwordResetDto: PasswordResetDto) {
    return this.authService.resetPassword(passwordResetDto);
  }

  // ==================== Get Current User ====================

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user' })
  @ApiResponse({ status: 200, description: 'Returns current user data with allowed features' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCurrentUser(@CurrentUser() user: User) {
    // The JWT strategy already adds allowedFeatures to the user object
    return {
      user,
    };
  }

  // ==================== Logout Endpoint ====================

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout user' })
  @ApiResponse({ status: 200, description: 'User successfully logged out' })
  async logout(@CurrentUser() user: User, @Res({ passthrough: true }) res: Response) {
    const isDemo = user.isDemo || false;
    const userId = user.id;

    // Revoke the session if sessionId is present
    const userWithSession = user as User & { sessionId?: string };
    if (userWithSession.sessionId) {
      try {
        await this.authService.revokeSession(userWithSession.sessionId, userId);
      } catch (error) {
        // Session might already be revoked or not found, continue with logout
        this.logger.warn(`Error revoking session during logout: ${error.message}`);
      }
    }

    // Clear auth cookies
    this.clearAuthCookies(res);

    // Schedule demo user cleanup via Bull queue (guaranteed execution)
    if (isDemo) {
      this.logger.log(`Scheduling cleanup for demo user ${userId}`);
      await this.authJobsQueue.add('demo-user-cleanup', { userId } as DemoUserCleanupJob, {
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

  /**
   * Extract client IP address from request, properly handling X-Forwarded-For header
   * for requests behind load balancers or proxies
   */
  private getClientIp(req: Request): string {
    // Check X-Forwarded-For header first (set by load balancers/proxies)
    const forwardedFor = req.headers['x-forwarded-for'];
    if (forwardedFor) {
      // X-Forwarded-For can contain multiple IPs: client, proxy1, proxy2
      // The first IP is the original client IP
      const ips = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)
        .split(',')
        .map((ip) => ip.trim());
      return ips[0] || req.socket.remoteAddress || 'Unknown';
    }

    // Fallback to direct IP
    return req.ip || req.socket.remoteAddress || 'Unknown';
  }
}
