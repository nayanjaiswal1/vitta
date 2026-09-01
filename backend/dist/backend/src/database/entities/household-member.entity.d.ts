import { SoftDeletableEntity } from '../common/base.entity';
import { HouseholdMemberStatus, HouseholdRole } from './enums';
import { Household } from './household.entity';
import { User } from './user.entity';
export declare class HouseholdMember extends SoftDeletableEntity {
    householdId: string;
    household: Household;
    userId: string;
    user: User;
    role: HouseholdRole;
    status: HouseholdMemberStatus;
    nickname: string | null;
    permissions: string[];
    joinedAt: Date;
    guestExpiresAt: Date | null;
}
