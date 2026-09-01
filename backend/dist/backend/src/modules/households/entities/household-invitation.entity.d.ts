import { Household } from './household.entity';
import { User } from '@modules/auth/entities/user.entity';
import { HouseholdRole } from './household-membership.entity';
export declare enum InvitationStatus {
    PENDING = "PENDING",
    ACCEPTED = "ACCEPTED",
    REVOKED = "REVOKED",
    EXPIRED = "EXPIRED"
}
export declare class HouseholdInvitation {
    id: string;
    householdId: string;
    household: Household;
    invitedBy: string;
    inviter: User;
    email: string;
    recipientId: string | null;
    recipient: User | null;
    role: HouseholdRole;
    message: string | null;
    token: string;
    status: InvitationStatus;
    acceptedAt: Date | null;
    revokedAt: Date | null;
    revokedBy: string | null;
    expiresAt: Date;
    createdAt: Date;
}
