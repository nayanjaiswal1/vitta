import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDashboardPreference } from '@database/entities';
import { UpdateDashboardPreferencesDto } from './dto/update-preferences.dto';

@Injectable()
export class DashboardPreferencesService {
  constructor(
    @InjectRepository(UserDashboardPreference)
    private readonly dashboardPrefRepository: Repository<UserDashboardPreference>,
  ) {}

  async getPreferences(userId: string): Promise<UserDashboardPreference> {
    let preferences = await this.dashboardPrefRepository.findOne({ where: { userId } });
    if (!preferences) preferences = await this.createDefaultPreferences(userId);
    return preferences;
  }

  async updatePreferences(
    userId: string,
    dto: UpdateDashboardPreferencesDto,
  ): Promise<UserDashboardPreference> {
    let preferences = await this.dashboardPrefRepository.findOne({ where: { userId } });

    if (!preferences) {
      preferences = this.dashboardPrefRepository.create({ userId, widgets: dto.widgets });
    } else {
      preferences.widgets = dto.widgets;
    }

    return this.dashboardPrefRepository.save(preferences);
  }

  async resetToDefault(userId: string): Promise<UserDashboardPreference> {
    const existing = await this.dashboardPrefRepository.findOne({ where: { userId } });
    if (existing) await this.dashboardPrefRepository.remove(existing);
    return this.createDefaultPreferences(userId);
  }

  private async createDefaultPreferences(userId: string): Promise<UserDashboardPreference> {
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
}
