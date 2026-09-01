"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const config_1 = require("@nestjs/config");
const stripe_service_1 = require("./stripe.service");
const stripe_webhook_controller_1 = require("./stripe-webhook.controller");
const subscription_entity_1 = require("../../database/entities/subscription.entity");
const invoice_entity_1 = require("../../database/entities/invoice.entity");
const addon_entity_1 = require("../../database/entities/addon.entity");
const user_entity_1 = require("../../database/entities/user.entity");
const mail_module_1 = require("../mail/mail.module");
const notifications_module_1 = require("../notifications/notifications.module");
let PaymentsModule = class PaymentsModule {
};
exports.PaymentsModule = PaymentsModule;
exports.PaymentsModule = PaymentsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            config_1.ConfigModule,
            typeorm_1.TypeOrmModule.forFeature([subscription_entity_1.Subscription, invoice_entity_1.Invoice, addon_entity_1.Addon, user_entity_1.User]),
            mail_module_1.MailModule,
            notifications_module_1.NotificationsModule,
        ],
        controllers: [stripe_webhook_controller_1.StripeWebhookController],
        providers: [stripe_service_1.StripeService],
        exports: [stripe_service_1.StripeService],
    })
], PaymentsModule);
//# sourceMappingURL=payments.module.js.map