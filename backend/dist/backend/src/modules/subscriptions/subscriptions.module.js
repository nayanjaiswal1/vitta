"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SubscriptionsModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const subscriptions_controller_1 = require("./subscriptions.controller");
const subscriptions_service_1 = require("./subscriptions.service");
const addons_service_1 = require("./addons.service");
const subscription_entity_1 = require("../../database/entities/subscription.entity");
const usage_tracking_entity_1 = require("../../database/entities/usage-tracking.entity");
const invoice_entity_1 = require("../../database/entities/invoice.entity");
const addon_entity_1 = require("../../database/entities/addon.entity");
const addon_catalog_entity_1 = require("../../database/entities/addon-catalog.entity");
const user_entity_1 = require("../../database/entities/user.entity");
const promo_code_entity_1 = require("../../database/entities/promo-code.entity");
const promo_code_usage_entity_1 = require("../../database/entities/promo-code-usage.entity");
const promo_code_service_1 = require("./promo-code.service");
const payments_module_1 = require("../payments/payments.module");
let SubscriptionsModule = class SubscriptionsModule {
};
exports.SubscriptionsModule = SubscriptionsModule;
exports.SubscriptionsModule = SubscriptionsModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                subscription_entity_1.Subscription,
                usage_tracking_entity_1.UsageTracking,
                invoice_entity_1.Invoice,
                addon_entity_1.Addon,
                addon_catalog_entity_1.AddonCatalog,
                user_entity_1.User,
                promo_code_entity_1.PromoCode,
                promo_code_usage_entity_1.PromoCodeUsage,
            ]),
            payments_module_1.PaymentsModule,
        ],
        controllers: [subscriptions_controller_1.SubscriptionsController],
        providers: [subscriptions_service_1.SubscriptionsService, addons_service_1.AddonsService, promo_code_service_1.PromoCodeService],
        exports: [subscriptions_service_1.SubscriptionsService, addons_service_1.AddonsService, promo_code_service_1.PromoCodeService],
    })
], SubscriptionsModule);
//# sourceMappingURL=subscriptions.module.js.map