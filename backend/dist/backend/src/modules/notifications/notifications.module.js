"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var NotificationsModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationsModule = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const typeorm_1 = require("@nestjs/typeorm");
const notifications_service_1 = require("./notifications.service");
const reminders_service_1 = require("./reminders.service");
const notifications_controller_1 = require("./notifications.controller");
const reminders_controller_1 = require("./reminders.controller");
const notifications_gateway_1 = require("./notifications.gateway");
const entities_1 = require("../../database/entities");
let NotificationsModule = NotificationsModule_1 = class NotificationsModule {
    static forRoot() {
        const isWebSocketEnabled = process.env.ENABLE_WEBSOCKET === 'true';
        const providers = [notifications_service_1.NotificationsService, reminders_service_1.RemindersService];
        const exports = [notifications_service_1.NotificationsService, reminders_service_1.RemindersService];
        if (isWebSocketEnabled) {
            providers.push(notifications_gateway_1.NotificationsGateway);
            exports.push(notifications_gateway_1.NotificationsGateway);
            this.logger.log('✅ WebSocket Gateway enabled');
        }
        else {
            this.logger.warn('⚠️  WebSocket Gateway disabled - using polling mode');
        }
        return {
            module: NotificationsModule_1,
            imports: [typeorm_1.TypeOrmModule.forFeature([entities_1.Notification, entities_1.Reminder]), config_1.ConfigModule],
            controllers: [notifications_controller_1.NotificationsController, reminders_controller_1.RemindersController],
            providers,
            exports,
        };
    }
};
exports.NotificationsModule = NotificationsModule;
NotificationsModule.logger = new common_1.Logger(NotificationsModule_1.name);
exports.NotificationsModule = NotificationsModule = NotificationsModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({})
], NotificationsModule);
//# sourceMappingURL=notifications.module.js.map