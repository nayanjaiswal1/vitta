"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const bull_1 = require("@nestjs/bull");
const email_service_1 = require("./email.service");
const email_controller_1 = require("./email.controller");
const gmail_oauth_service_1 = require("./gmail-oauth.service");
const email_parser_service_1 = require("./email-parser.service");
const email_categorization_service_1 = require("./email-categorization.service");
const email_sync_processor_1 = require("./processors/email-sync.processor");
const gmail_service_1 = require("./services/gmail.service");
const email_classification_service_1 = require("./services/email-classification.service");
const entities_1 = require("../../database/entities");
const ai_module_1 = require("../ai/ai.module");
const settings_module_1 = require("../settings/settings.module");
const mail_module_1 = require("../mail/mail.module");
const import_module_1 = require("../import/import.module");
let EmailModule = class EmailModule {
};
exports.EmailModule = EmailModule;
exports.EmailModule = EmailModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([entities_1.EmailConnection, entities_1.Transaction, entities_1.Account, entities_1.EmailMessage, entities_1.Category, entities_1.User]),
            bull_1.BullModule.registerQueue({
                name: 'email',
                defaultJobOptions: {
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 2000,
                    },
                    removeOnComplete: {
                        age: 3600,
                        count: 100,
                    },
                    removeOnFail: {
                        age: 86400,
                    },
                },
                limiter: {
                    max: 50,
                    duration: 60000,
                },
                settings: {
                    stalledInterval: 30000,
                    maxStalledCount: 2,
                    lockDuration: 300000,
                    lockRenewTime: 150000,
                },
            }),
            config_1.ConfigModule,
            ai_module_1.AiModule,
            settings_module_1.SettingsModule,
            mail_module_1.MailModule,
            import_module_1.ImportModule,
        ],
        controllers: [email_controller_1.EmailController],
        providers: [
            email_service_1.EmailService,
            gmail_oauth_service_1.GmailOAuthService,
            email_parser_service_1.EmailParserService,
            email_categorization_service_1.EmailCategorizationService,
            email_sync_processor_1.EmailSyncProcessor,
            gmail_service_1.GmailService,
            email_classification_service_1.EmailClassificationService,
        ],
        exports: [email_service_1.EmailService],
    })
], EmailModule);
//# sourceMappingURL=email.module.js.map