import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSetting } from '@database/entities';
import { UpdateSettingsDto } from './dto/settings.dto';

// Alias for backward compat
export { UserSetting as UserSettings };

@Injectable()
export class UserSettingsService {
  private readonly logger = new Logger(UserSettingsService.name);

  constructor(
    @InjectRepository(UserSetting)
    private userSettingsRepository: Repository<UserSetting>,
  ) {}

  async getSettings(userId: string): Promise<UserSetting> {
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

  async updateSettings(userId: string, dto: UpdateSettingsDto): Promise<UserSetting> {
    const settings = await this.getSettings(userId);
    const prefs = (settings.preferences as any) ?? {};

    if (dto.locale !== undefined) settings.locale = dto.locale;
    if (dto.timezone !== undefined) settings.timezone = dto.timezone;
    if (dto.currency !== undefined) settings.currency = dto.currency;
    if (dto.theme !== undefined) settings.theme = dto.theme;
    if (dto.analyticsEnabled !== undefined) settings.analyticsEnabled = dto.analyticsEnabled;

    // Gmail/email preferences stored in jsonb
    if (dto.gmailIntegrationEnabled !== undefined)
      prefs.gmailIntegrationEnabled = dto.gmailIntegrationEnabled;
    if (dto.emailStartDate !== undefined) prefs.emailStartDate = dto.emailStartDate;
    if (dto.emailEndDate !== undefined) prefs.emailEndDate = dto.emailEndDate;
    if (dto.trackedSenderEmails !== undefined) prefs.trackedSenderEmails = dto.trackedSenderEmails;
    if (dto.autoCreateTransactions !== undefined)
      prefs.autoCreateTransactions = dto.autoCreateTransactions;
    if (dto.notifyOnNewTransactions !== undefined)
      prefs.notifyOnNewTransactions = dto.notifyOnNewTransactions;
    if (dto.parsingPreferences !== undefined) {
      prefs.parsingPreferences = { ...prefs.parsingPreferences, ...dto.parsingPreferences };
    }
    if (dto.monthlyIncome !== undefined) prefs.monthlyIncome = dto.monthlyIncome;
    if (dto.fixedExpenses !== undefined) prefs.fixedExpenses = dto.fixedExpenses;
    if (dto.hideAmountsBelow !== undefined) prefs.hideAmountsBelow = dto.hideAmountsBelow;
    if (dto.trackingStartDate !== undefined) prefs.trackingStartDate = dto.trackingStartDate;
    if (dto.lockedUntil !== undefined) prefs.lockedUntil = dto.lockedUntil;

    settings.preferences = prefs;
    await this.userSettingsRepository.save(settings);
    this.logger.log(`Updated settings for user ${userId}`);

    return settings;
  }

  async enableGmailIntegration(userId: string): Promise<UserSetting> {
    const settings = await this.getSettings(userId);
    settings.preferences = { ...(settings.preferences as any), gmailIntegrationEnabled: true };
    await this.userSettingsRepository.save(settings);
    return settings;
  }

  async disableGmailIntegration(userId: string): Promise<UserSetting> {
    const settings = await this.getSettings(userId);
    settings.preferences = { ...(settings.preferences as any), gmailIntegrationEnabled: false };
    await this.userSettingsRepository.save(settings);
    return settings;
  }

  async getOrCreateUserConfig(userId: string): Promise<UserSetting> {
    return this.getSettings(userId);
  }
}
