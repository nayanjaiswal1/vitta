"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const jwt_1 = require("@nestjs/jwt");
const passport_1 = require("@nestjs/passport");
const config_1 = require("@nestjs/config");
const throttler_1 = require("@nestjs/throttler");
const core_1 = require("@nestjs/core");
const bull_1 = require("@nestjs/bull");
const auth_controller_1 = require("./auth.controller");
const auth_service_1 = require("./auth.service");
const auth_jobs_processor_1 = require("./auth-jobs.processor");
const jwt_strategy_1 = require("./strategies/jwt.strategy");
const entities_1 = require("../../database/entities");
const sessions_module_1 = require("../sessions/sessions.module");
const mail_module_1 = require("../mail/mail.module");
const sms_module_1 = require("../sms/sms.module");
const auth_jobs_processor_2 = require("./auth-jobs.processor");
let AuthModule = class AuthModule {
};
exports.AuthModule = AuthModule;
exports.AuthModule = AuthModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.User,
                entities_1.Account,
                entities_1.Category,
                entities_1.Transaction,
                entities_1.Budget,
                entities_1.InvestmentLot,
                entities_1.Tag,
                entities_1.Reminder,
                entities_1.Notification,
                entities_1.PhoneVerification,
                entities_1.OAuthConnection,
                entities_1.TwoFactorBackupCode,
                entities_1.Subscription,
            ]),
            passport_1.PassportModule.register({ defaultStrategy: 'jwt' }),
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                useFactory: async (configService) => ({
                    secret: configService.get('jwt.secret'),
                    signOptions: {
                        expiresIn: configService.get('jwt.expiresIn'),
                    },
                }),
                inject: [config_1.ConfigService],
            }),
            throttler_1.ThrottlerModule.forRoot([
                {
                    name: 'short',
                    ttl: 1000,
                    limit: 3,
                },
                {
                    name: 'medium',
                    ttl: 60000,
                    limit: 20,
                },
            ]),
            bull_1.BullModule.registerQueue({
                name: auth_jobs_processor_2.AUTH_JOBS_QUEUE,
            }),
            sessions_module_1.SessionsModule,
            mail_module_1.MailModule,
            sms_module_1.SmsModule,
        ],
        controllers: [auth_controller_1.AuthController],
        providers: [
            auth_service_1.AuthService,
            auth_jobs_processor_1.AuthJobsProcessor,
            jwt_strategy_1.JwtStrategy,
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard,
            },
        ],
        exports: [auth_service_1.AuthService, jwt_strategy_1.JwtStrategy],
    })
], AuthModule);
//# sourceMappingURL=auth.module.js.map