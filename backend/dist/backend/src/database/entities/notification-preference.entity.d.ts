import { BaseEntity } from '../common/base.entity';
import { NotificationKind } from './enums';
import { User } from './user.entity';
export declare class NotificationPreference extends BaseEntity {
    userId: string;
    user: User;
    kind: NotificationKind;
    inApp: boolean;
    email: boolean;
    push: boolean;
}
