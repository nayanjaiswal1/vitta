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
var UserSettingsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsService = exports.UserSettings = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
Object.defineProperty(exports, "UserSettings", { enumerable: true, get: function () { return entities_1.UserSetting; } });
let UserSettingsService = UserSettingsService_1 = class UserSettingsService {
    constructor(userSettingsRepository) {
        this.userSettingsRepository = userSettingsRepository;
        this.logger = new common_1.Logger(UserSettingsService_1.name);
    }
    async getSettings(userId) {
        let settings = await this.userSettingsRepository.findOne({ where: { userId } });
        if (!settings) {
            settings = this.userSettingsRepository.create({
                userId,
                preferences: {
                    gmailIntegrationEnabled: false,
                    autoCreateTransactions: true,
                    notifyOnNewTransactions: true,
                    parsingPreferences: { minConfidenceScore: 0.7, skipDuplicates: true },
                },
            });
            await this.userSettingsRepository.save(settings);
            this.logger.log(`Created default settings for user ${userId}`);
        }
        return settings;
    }
    async updateSettings(userId, dto) {
        const settings = await this.getSettings(userId);
        const prefs = settings.preferences ?? {};
        if (dto.locale !== undefined)
            settings.locale = dto.locale;
        if (dto.timezone !== undefined)
            settings.timezone = dto.timezone;
        if (dto.currency !== undefined)
            settings.currency = dto.currency;
        if (dto.theme !== undefined)
            settings.theme = dto.theme;
        if (dto.analyticsEnabled !== undefined)
            settings.analyticsEnabled = dto.analyticsEnabled;
        if (dto.gmailIntegrationEnabled !== undefined)
            prefs.gmailIntegrationEnabled = dto.gmailIntegrationEnabled;
        if (dto.emailStartDate !== undefined)
            prefs.emailStartDate = dto.emailStartDate;
        if (dto.emailEndDate !== undefined)
            prefs.emailEndDate = dto.emailEndDate;
        if (dto.trackedSenderEmails !== undefined)
            prefs.trackedSenderEmails = dto.trackedSenderEmails;
        if (dto.autoCreateTransactions !== undefined)
            prefs.autoCreateTransactions = dto.autoCreateTransactions;
        if (dto.notifyOnNewTransactions !== undefined)
            prefs.notifyOnNewTransactions = dto.notifyOnNewTransactions;
        if (dto.parsingPreferences !== undefined) {
            prefs.parsingPreferences = { ...prefs.parsingPreferences, ...dto.parsingPreferences };
        }
        if (dto.monthlyIncome !== undefined)
            prefs.monthlyIncome = dto.monthlyIncome;
        if (dto.fixedExpenses !== undefined)
            prefs.fixedExpenses = dto.fixedExpenses;
        if (dto.hideAmountsBelow !== undefined)
            prefs.hideAmountsBelow = dto.hideAmountsBelow;
        if (dto.trackingStartDate !== undefined)
            prefs.trackingStartDate = dto.trackingStartDate;
        if (dto.lockedUntil !== undefined)
            prefs.lockedUntil = dto.lockedUntil;
        settings.preferences = prefs;
        await this.userSettingsRepository.save(settings);
        this.logger.log(`Updated settings for user ${userId}`);
        return settings;
    }
    async enableGmailIntegration(userId) {
        const settings = await this.getSettings(userId);
        settings.preferences = { ...settings.preferences, gmailIntegrationEnabled: true };
        await this.userSettingsRepository.save(settings);
        return settings;
    }
    async disableGmailIntegration(userId) {
        const settings = await this.getSettings(userId);
        settings.preferences = { ...settings.preferences, gmailIntegrationEnabled: false };
        await this.userSettingsRepository.save(settings);
        return settings;
    }
    async getOrCreateUserConfig(userId) {
        return this.getSettings(userId);
    }
};
exports.UserSettingsService = UserSettingsService;
exports.UserSettingsService = UserSettingsService = UserSettingsService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.UserSetting)),
    __metadata("design:paramtypes", [typeorm_2.Repository])
], UserSettingsService);
