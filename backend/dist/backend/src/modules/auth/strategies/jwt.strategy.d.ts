import { Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { User, UserRole, SubscriptionTier, Subscription } from '@database/entities';
import { SessionsService } from '@modules/sessions/sessions.service';
import { FeatureFlag } from '@common/config/subscription-config';
export interface JwtPayload {
    sub: string;
    email: string;
    sessionId?: string;
}
declare const JwtStrategy_base: new (...args: any[]) => Strategy;
export declare class JwtStrategy extends JwtStrategy_base {
    private configService;
    private userRepository;
    private subscriptionRepository;
    private sessionsService;
    private readonly logger;
    constructor(configService: ConfigService, userRepository: Repository<User>, subscriptionRepository: Repository<Subscription>, sessionsService: SessionsService);
    validate(payload: JwtPayload): Promise<{
        id: string;
        userId: string;
        email: string;
        firstName: string;
        lastName: string;
        role: UserRole;
        subscriptionTier: SubscriptionTier;
        sessionId: string;
        allowedFeatures: FeatureFlag[];
        isDemo: boolean;
    }>;
}
export {};
