import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole, SubscriptionTier } from '@database/entities';
import { SessionsService } from '@modules/sessions/sessions.service';
import { Request } from 'express';
import { getTierFeatures, FeatureFlag } from '@common/config/subscription-config';

export interface JwtPayload {
  sub: string;
  email: string;
  sessionId?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(JwtStrategy.name);

  constructor(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    private configService: ConfigService,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private sessionsService: SessionsService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        // First, try to extract from cookie
        (request: Request) => {
          return request?.cookies?.accessToken;
        },
        // Fallback to Authorization header for backward compatibility
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.userRepository.findOne({
      where: { id: payload.sub, isActive: true },
    });

    if (!user) {
      throw new UnauthorizedException('User not found or inactive');
    }

    // Validate session if sessionId is present
    if (payload.sessionId) {
      const session = await this.sessionsService.getSessionById(payload.sessionId);

      if (!session) {
        throw new UnauthorizedException('Session not found or expired');
      }

      // Update session activity asynchronously (don't await to avoid blocking)
      this.sessionsService.updateSessionActivity(payload.sessionId).catch((error) => {
        this.logger.warn(
          `Failed to update session activity for session ${payload.sessionId}`,
          error,
        );
      });
    }

    // Get allowed features based on subscription tier
    // Admin users get all features
    // TODO: join Subscription table for subscriptionTier
    let allowedFeatures: FeatureFlag[];
    if (user.role === UserRole.ADMIN) {
      // Admin gets all features
      allowedFeatures = Object.values(FeatureFlag);
    } else {
      allowedFeatures = getTierFeatures(SubscriptionTier.FREE);
    }

    return {
      id: user.id,
      // Keep backward compatibility for modules expecting `req.user.userId`
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      // TODO: join Subscription table for subscriptionTier
      subscriptionTier: SubscriptionTier.FREE,
      sessionId: payload.sessionId,
      allowedFeatures,
      isDemo: user.isDemo,
    };
  }
}
