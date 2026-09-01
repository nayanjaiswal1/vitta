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
Object.defineProperty(exports, "__esModule", { value: true });
exports.DashboardPreferencesService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
let DashboardPreferencesService = class DashboardPreferencesService {
    constructor(dashboardPrefRepository) {
        this.dashboardPrefRepository = dashboardPrefRepository;
    }
    async getPreferences(userId) {
        let preferences = await this.dashboardPrefRepository.findOne({ where: { userId } });
        if (!preferences)
            preferences = await this.createDefaultPreferences(userId);
        return preferences;
    }
    async updatePreferences(userId, dto) {
        let preferences = await this.dashboardPrefRepository.findOne({ where: { userId } });
        if (!preferences) {
            preferences = this.dashboardPrefRepository.create({ userId, widgets: dto.widgets });
        }
        else {
            preferences.widgets = dto.widgets;
        }
        return this.dashboardPrefRepository.save(preferences);
    }
    async resetToDefault(userId) {
        const existing = await this.dashboardPrefRepository.findOne({ where: { userId } });
        if (existing)
            await this.dashboardPrefRepository.remove(existing);
        return this.createDefaultPreferences(userId);
    }
    async createDefaultPreferences(userId) {
        const defaultWidgets = [
            { id: 'total-balance', kind: 'total-balance', position: 0 },
            { id: 'income-expense', kind: 'income-expense', position: 1 },
            {
                id: 'recent-transactions',
                kind: 'recent-transactions',
                position: 2,
                config: { title: 'Recent Transactions' },
            },
            { id: 'spending-by-category', kind: 'spending-by-category', position: 3 },
            { id: 'budget-overview', kind: 'budget-overview', position: 4 },
            { id: 'monthly-trend', kind: 'monthly-trend', position: 5 },
            { id: 'account-balances', kind: 'account-balances', position: 6 },
            { id: 'net-worth', kind: 'net-worth', position: 7 },
        ];
        const preferences = this.dashboardPrefRepository.create({ userId, widgets: defaultWidgets });
        return this.dashboardPrefRepository.save(preferences);
    }
};
exports.DashboardPreferencesService = DashboardPreferencesService;
exports.DashboardPreferencesService = DashboardPreferencesService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.UserDashboardPreference)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], DashboardPreferencesService);
//# sourceMappingURL=dashboard-preferences.service.js.map