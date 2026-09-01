import { BaseEntity } from '../common/base.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroupMember } from './ledger-group-member.entity';
export declare class LedgerEntrySplit extends BaseEntity {
    entryId: string;
    entry: LedgerEntry;
    memberId: string;
    member: LedgerGroupMember;
    shareAmount: number;
    shareUnits: string | null;
}
