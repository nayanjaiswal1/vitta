import { BaseEntity } from '../common/base.entity';
import { InvitationKind, InvitationStatus } from './enums';
import { User } from './user.entity';
export declare class Invitation extends BaseEntity {
    invitedByUserId: string;
    invitedByUser: User;
    email: string;
    phone: string | null;
    invitedName: string | null;
    status: InvitationStatus;
    kind: InvitationKind;
    targetId: string | null;
    tokenHash: string;
    expiresAt: Date;
    acceptedAt: Date | null;
    acceptedByUserId: string | null;
    acceptedByUser: User | null;
    message: string | null;
    metadata: Record<string, unknown> | null;
}
