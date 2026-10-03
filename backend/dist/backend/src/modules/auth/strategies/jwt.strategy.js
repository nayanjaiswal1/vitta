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
var JwtStrategy_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.JwtStrategy = void 0;
const common_1 = require("@nestjs/common");
const passport_1 = require("@nestjs/passport");
const passport_jwt_1 = require("passport-jwt");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../../database/entities");
const sessions_service_1 = require("../../sessions/sessions.service");
const subscription_config_1 = require("../../../common/config/subscription-config");
const ACTIVE_SUBSCRIPTION_STATUSES = [
    entities_1.SubscriptionStatus.ACTIVE,
    entities_1.SubscriptionStatus.TRIALING,
    entities_1.SubscriptionStatus.PAST_DUE,
];
const SESSION_ACTIVITY_INTERVAL_MS = 60_000;
let JwtStrategy = JwtStrategy_1 = class JwtStrategy extends (0, passport_1.PassportStrategy)(passport_jwt_1.Strategy) {
    constructor(configService, userRepository, subscriptionRepository, sessionsService) {
        super({
            jwtFromRequest: passport_jwt_1.ExtractJwt.fromExtractors([
                (request) => {
                    return request?.cookies?.accessToken;
                },
                passport_jwt_1.ExtractJwt.fromAuthHeaderAsBearerToken(),
            ]),
            ignoreExpiration: false,
            secretOrKey: configService.get('jwt.secret'),
        });
        this.configService = configService;
        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.sessionsService = sessionsService;
        this.logger = new common_1.Logger(JwtStrategy_1.name);
    }
    async validate(payload) {
        const [user, session, subscription] = await Promise.all([
            this.userRepository.findOne({ where: { id: payload.sub, isActive: true } }),
            payload.sessionId ? this.sessionsService.getSessionById(payload.sessionId) : null,
            this.subscriptionRepository.findOne({
                where: { userId: payload.sub, status: (0, typeorm_2.In)(ACTIVE_SUBSCRIPTION_STATUSES) },
            }),
        ]);
        if (!user) {
            throw new common_1.UnauthorizedException('User not found or inactive');
        }
        if (payload.sessionId) {
            if (!session) {
                throw new common_1.UnauthorizedException('Session not found or expired');
            }
            const stale = !session.lastActiveAt ||
                Date.now() - new Date(session.lastActiveAt).getTime() > SESSION_ACTIVITY_INTERVAL_MS;
            if (stale) {
                this.sessionsService.updateSessionActivity(payload.sessionId).catch((error) => {
                    this.logger.warn(`Failed to update session activity for session ${payload.sessionId}`, error);
                });
            }
        }
        let allowedFeatures;
        let subscriptionTier = entities_1.SubscriptionTier.FREE;
        if (user.role === entities_1.UserRole.ADMIN) {
            allowedFeatures = Object.values(subscription_config_1.FeatureFlag);
            subscriptionTier = entities_1.SubscriptionTier.ENTERPRISE;
        }
        else {
            subscriptionTier = subscription?.tier ?? entities_1.SubscriptionTier.FREE;
            allowedFeatures = (0, subscription_config_1.getTierFeatures)(subscriptionTier);
        }
        return {
            id: user.id,
            userId: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            subscriptionTier,
            sessionId: payload.sessionId,
            allowedFeatures,
            isDemo: user.isDemo,
        };
    }
};
exports.JwtStrategy = JwtStrategy;
exports.JwtStrategy = JwtStrategy = JwtStrategy_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Subscription)),
    __metadata("design:paramtypes", [config_1.ConfigService,
        typeorm_2.Repository,
        typeorm_2.Repository,
        sessions_service_1.SessionsService])
], JwtStrategy);
