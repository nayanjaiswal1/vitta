import { Repository } from 'typeorm';
import { UserDashboardPreference } from '@database/entities';
import { UpdateDashboardPreferencesDto } from './dto/update-preferences.dto';
export declare class DashboardPreferencesService {
    private readonly dashboardPrefRepository;
    constructor(dashboardPrefRepository: Repository<UserDashboardPreference>);
    getPreferences(userId: string): Promise<UserDashboardPreference>;
    updatePreferences(userId: string, dto: UpdateDashboardPreferencesDto): Promise<UserDashboardPreference>;
    resetToDefault(userId: string): Promise<UserDashboardPreference>;
    private createDefaultPreferences;
}
