import { BaseEntity } from '../common/base.entity';
import { ConnectionStatus } from './enums';
import { User } from './user.entity';
export declare class UserConnection extends BaseEntity {
    userIdLow: string;
    userLow: User;
    userIdHigh: string;
    userHigh: User;
    initiatedByUserId: string;
    status: ConnectionStatus;
    message: string | null;
    acceptedAt: Date | null;
    blockedAt: Date | null;
}
