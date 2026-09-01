import { DashboardPreferencesService } from './dashboard-preferences.service';
import { UpdateDashboardPreferencesDto } from './dto/update-preferences.dto';
export declare class DashboardPreferencesController {
    private readonly dashboardPreferencesService;
    constructor(dashboardPreferencesService: DashboardPreferencesService);
    getPreferences(req: any): Promise<import("../../database/entities").UserDashboardPreference>;
    updatePreferences(req: any, dto: UpdateDashboardPreferencesDto): Promise<import("../../database/entities").UserDashboardPreference>;
    resetToDefault(req: any): Promise<import("../../database/entities").UserDashboardPreference>;
}
