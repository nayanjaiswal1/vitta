import { BaseEntity } from '../common/base.entity';
import { NotificationKind, NotificationStatus } from './enums';
import { User } from './user.entity';
export declare class Notification extends BaseEntity {
    userId: string;
    user: User;
    kind: NotificationKind;
    status: NotificationStatus;
    title: string;
    body: string | null;
    data: Record<string, unknown> | null;
    readAt: Date | null;
}
