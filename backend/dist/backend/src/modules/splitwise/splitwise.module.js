"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SplitwiseModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const jwt_1 = require("@nestjs/jwt");
const typeorm_1 = require("@nestjs/typeorm");
const bull_1 = require("@nestjs/bull");
const entities_1 = require("../../database/entities");
const groups_module_1 = require("../groups/groups.module");
const splitwise_controller_1 = require("./splitwise.controller");
const splitwise_service_1 = require("./splitwise.service");
const splitwise_sync_service_1 = require("./splitwise-sync.service");
const splitwise_client_1 = require("./splitwise.client");
const splitwise_cron_service_1 = require("./splitwise-cron.service");
const splitwise_sync_processor_1 = require("./processors/splitwise-sync.processor");
let SplitwiseModule = class SplitwiseModule {
};
exports.SplitwiseModule = SplitwiseModule;
exports.SplitwiseModule = SplitwiseModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule,
            typeorm_1.TypeOrmModule.forFeature([
                entities_1.OAuthConnection,
                entities_1.LedgerGroup,
                entities_1.LedgerGroupMember,
                entities_1.LedgerEntry,
                entities_1.Category,
                entities_1.User,
            ]),
            jwt_1.JwtModule.registerAsync({
                imports: [config_1.ConfigModule],
                useFactory: (configService) => ({
                    secret: configService.get('jwt.secret'),
                }),
                inject: [config_1.ConfigService],
            }),
            bull_1.BullModule.registerQueue({
                name: 'splitwise',
                defaultJobOptions: {
                    attempts: 3,
                    backoff: { type: 'exponential', delay: 5000 },
                    removeOnComplete: { age: 3600, count: 100 },
                    removeOnFail: { age: 86400 },
                },
                limiter: {
                    max: 30,
                    duration: 60000,
                },
            }),
            groups_module_1.GroupsModule,
        ],
        controllers: [splitwise_controller_1.SplitwiseController],
        providers: [
            splitwise_service_1.SplitwiseService,
            splitwise_sync_service_1.SplitwiseSyncService,
            splitwise_client_1.SplitwiseClient,
            splitwise_cron_service_1.SplitwiseCronService,
            splitwise_sync_processor_1.SplitwiseSyncProcessor,
        ],
        exports: [splitwise_service_1.SplitwiseService],
    })
], SplitwiseModule);
//# sourceMappingURL=splitwise.module.js.map