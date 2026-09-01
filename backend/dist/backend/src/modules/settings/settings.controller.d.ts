import { UserSettingsService } from './user-settings.service';
import { UpdateSettingsDto } from './dto/settings.dto';
export declare class SettingsController {
    private readonly settingsService;
    private readonly logger;
    constructor(settingsService: UserSettingsService);
    getSettings(req: any): Promise<import("./user-settings.service").UserSettings>;
    updateSettings(req: any, dto: UpdateSettingsDto): Promise<import("./user-settings.service").UserSettings>;
    enableGmailIntegration(req: any): Promise<import("./user-settings.service").UserSettings>;
    disableGmailIntegration(req: any): Promise<import("./user-settings.service").UserSettings>;
}
