import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class UserDashboardPreference extends BaseEntity {
    userId: string;
    user: User;
    widgets: Array<{
        id: string;
        kind: string;
        position: number;
        config?: Record<string, unknown>;
    }>;
}
