import { SoftDeletableEntity } from '../common/base.entity';
import { LedgerMemberRole } from './enums';
import { LedgerGroup } from './ledger-group.entity';
import { User } from './user.entity';
export declare class LedgerGroupMember extends SoftDeletableEntity {
    groupId: string;
    group: LedgerGroup;
    userId: string | null;
    user: User | null;
    displayName: string | null;
    externalEmail: string | null;
    externalPhone: string | null;
    role: LedgerMemberRole;
    balance: number;
    isActive: boolean;
    leftAt: Date | null;
    splitwiseId: string | null;
    get displayLabel(): string;
}
