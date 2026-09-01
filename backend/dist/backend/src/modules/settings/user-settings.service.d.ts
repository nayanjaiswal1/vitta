import { Repository } from 'typeorm';
import { UserSetting } from '@database/entities';
import { UpdateSettingsDto } from './dto/settings.dto';
export { UserSetting as UserSettings };
export declare class UserSettingsService {
    private userSettingsRepository;
    private readonly logger;
    constructor(userSettingsRepository: Repository<UserSetting>);
    getSettings(userId: string): Promise<UserSetting>;
    updateSettings(userId: string, dto: UpdateSettingsDto): Promise<UserSetting>;
    enableGmailIntegration(userId: string): Promise<UserSetting>;
    disableGmailIntegration(userId: string): Promise<UserSetting>;
    getOrCreateUserConfig(userId: string): Promise<UserSetting>;
}
