import { SoftDeletableEntity } from '../common/base.entity';
import { LedgerGroupType } from './enums';
import { Household } from './household.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroupMember } from './ledger-group-member.entity';
import { User } from './user.entity';
export declare class LedgerGroup extends SoftDeletableEntity {
    name: string;
    description: string | null;
    type: LedgerGroupType;
    currency: string;
    icon: string | null;
    color: string | null;
    isActive: boolean;
    participantCount: number;
    ownerUserId: string;
    ownerUser: User;
    householdId: string | null;
    household: Household | null;
    splitwiseId: string | null;
    members: LedgerGroupMember[];
    entries: LedgerEntry[];
}
