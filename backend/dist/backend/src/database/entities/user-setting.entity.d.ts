import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class UserSetting extends BaseEntity {
    userId: string;
    user: User;
    locale: string;
    timezone: string;
    currency: string;
    theme: string;
    analyticsEnabled: boolean;
    preferences: Record<string, unknown>;
}
