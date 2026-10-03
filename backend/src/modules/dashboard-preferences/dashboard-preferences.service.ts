import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserDashboardPreference } from '@database/entities';
import { UpdateDashboardPreferencesDto, WidgetSize } from './dto/update-preferences.dto';

// The old single 'salary-diagram' widget, split into one widget per part.
const SALARY_DIAGRAM_WIDGETS: Array<{ type: string; size: WidgetSize }> = [
  { type: 'salary-credit', size: 'medium' },
  { type: 'salary-sent', size: 'medium' },
  { type: 'salary-used', size: 'medium' },
  { type: 'salary-expenses', size: 'large' },
];

// Salary Flow's sections lead; the rest pair a 2-column widget with a 1-column one per row so
// the 3-column grid has no holes. The month/account picker lives in the page's sticky bar.
const DEFAULT_WIDGETS: Array<{ type: string; size: WidgetSize }> = [
  { type: 'salary-credit', size: 'medium' },
  { type: 'salary-sent', size: 'medium' },
  { type: 'salary-used', size: 'medium' },
  { type: 'salary-expenses', size: 'large' },
  { type: 'net-worth', size: 'medium' },
  { type: 'salary-recent', size: 'large' },
  { type: 'salary-attention', size: 'medium' },
  { type: 'cash-flow', size: 'large' },
  { type: 'account-balances', size: 'medium' },
];
@Injectable()
export class DashboardPreferencesService {
  constructor(
    @InjectRepository(UserDashboardPreference)
    private readonly dashboardPrefRepository: Repository<UserDashboardPreference>,
  ) {}

  async getPreferences(userId: string): Promise<UserDashboardPreference> {
    const preferences = await this.dashboardPrefRepository.findOne({ where: { userId } });
    if (!preferences) return this.createDefaultPreferences(userId);
    // Rows from before the type/size/visible shape could never be saved by the UI, so they only
    // ever held the old defaults; the short-lived single 'salary-flow' widget was replaced by its
    // sections. Rebuild both from the current defaults.
    if (preferences.widgets.some((w) => !w.type || w.type === 'salary-flow')) {
      await this.dashboardPrefRepository.remove(preferences);
      return this.createDefaultPreferences(userId);
    }
    const diagram = preferences.widgets.find((w) => w.type === 'salary-diagram');
    if (diagram) {
      // Keep the user's layout; swap the old diagram for its parts in the same spot.
      preferences.widgets = preferences.widgets
        .flatMap((w) =>
          w === diagram
            ? SALARY_DIAGRAM_WIDGETS.map((d) => ({ ...d, id: d.type, visible: diagram.visible }))
            : [w],
        )
        .map((w, position) => ({ ...w, position }));
      return this.dashboardPrefRepository.save(preferences);
    }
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
    const preferences = this.dashboardPrefRepository.create({
      userId,
      widgets: DEFAULT_WIDGETS.map((w, position) => ({
        ...w,
        id: w.type,
        position,
        visible: true,
      })),
    });
    return this.dashboardPrefRepository.save(preferences);
  }
}
