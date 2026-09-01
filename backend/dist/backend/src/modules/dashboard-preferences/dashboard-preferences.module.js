"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardPreferencesModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const dashboard_preferences_controller_1 = require("./dashboard-preferences.controller");
const dashboard_preferences_service_1 = require("./dashboard-preferences.service");
const user_dashboard_preference_entity_1 = require("../../database/entities/user-dashboard-preference.entity");
let DashboardPreferencesModule = class DashboardPreferencesModule {
};
exports.DashboardPreferencesModule = DashboardPreferencesModule;
exports.DashboardPreferencesModule = DashboardPreferencesModule = __decorate([
    (0, common_1.Module)({
        imports: [typeorm_1.TypeOrmModule.forFeature([user_dashboard_preference_entity_1.UserDashboardPreference])],
        controllers: [dashboard_preferences_controller_1.DashboardPreferencesController],
        providers: [dashboard_preferences_service_1.DashboardPreferencesService],
        exports: [dashboard_preferences_service_1.DashboardPreferencesService],
    })
], DashboardPreferencesModule);
//# sourceMappingURL=dashboard-preferences.module.js.map