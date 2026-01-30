import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserSettings } from '@database/entities/user-settings.entity';
import { UpdateSettingsDto } from './dto/settings.dto';

@Injectable()
export class UserSettingsService {
  private readonly logger = new Logger(UserSettingsService.name);

  constructor(
    @InjectRepository(UserSettings)
    private userSettingsRepository: Repository<UserSettings>,
  ) {}

  /**
   * Get or create user settings
   */
  async getSettings(userId: string): Promise<UserSettings> {
    let settings = await this.userSettingsRepository.findOne({
      where: { userId },
    });

    if (!settings) {
      // Create default settings
      settings = this.userSettingsRepository.create({
        userId,
        gmailIntegrationEnabled: false,
        autoCreateTransactions: true,
        notifyOnNewTransactions: true,
        parsingPreferences: {
          minConfidenceScore: 0.7,
          skipDuplicates: true,
        },
      });
      await this.userSettingsRepository.save(settings);
      this.logger.log(`Created default settings for user ${userId}`);
    }

    return settings;
  }

  /**
   * Update user settings
   */
  async updateSettings(userId: string, dto: UpdateSettingsDto): Promise<UserSettings> {
    const settings = await this.getSettings(userId);

    // Update fields
    if (dto.gmailIntegrationEnabled !== undefined) {
      settings.gmailIntegrationEnabled = dto.gmailIntegrationEnabled;
    }
    if (dto.emailStartDate !== undefined) {
      settings.emailStartDate = dto.emailStartDate;
    }
    if (dto.emailEndDate !== undefined) {
      settings.emailEndDate = dto.emailEndDate;
    }
    if (dto.trackedSenderEmails !== undefined) {
      settings.trackedSenderEmails = dto.trackedSenderEmails;
    }
    if (dto.autoCreateTransactions !== undefined) {
      settings.autoCreateTransactions = dto.autoCreateTransactions;
    }
    if (dto.notifyOnNewTransactions !== undefined) {
      settings.notifyOnNewTransactions = dto.notifyOnNewTransactions;
    }
    if (dto.parsingPreferences !== undefined) {
      settings.parsingPreferences = {
        ...settings.parsingPreferences,
        ...dto.parsingPreferences,
      };
    }

    await this.userSettingsRepository.save(settings);
    this.logger.log(`Updated settings for user ${userId}`);

    return settings;
  }

  /**
   * Enable Gmail integration
   */
  async enableGmailIntegration(userId: string): Promise<UserSettings> {
    const settings = await this.getSettings(userId);
    settings.gmailIntegrationEnabled = true;
    await this.userSettingsRepository.save(settings);
    this.logger.log(`Enabled Gmail integration for user ${userId}`);
    return settings;
  }

  /**
   * Disable Gmail integration
   */
  async disableGmailIntegration(userId: string): Promise<UserSettings> {
    const settings = await this.getSettings(userId);
    settings.gmailIntegrationEnabled = false;
    await this.userSettingsRepository.save(settings);
    this.logger.log(`Disabled Gmail integration for user ${userId}`);
    return settings;
  }

  /**
   * Get or create settings (alias for getSettings)
   */
  async getOrCreateUserConfig(userId: string): Promise<UserSettings> {
    return this.getSettings(userId);
  }
}
