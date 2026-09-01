import { SoftDeletableEntity } from '../common/base.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { LedgerGroup } from './ledger-group.entity';
import { User } from './user.entity';
export declare class LedgerComment extends SoftDeletableEntity {
    groupId: string;
    group: LedgerGroup;
    entryId: string | null;
    entry: LedgerEntry | null;
    authorUserId: string;
    authorUser: User;
    parentCommentId: string | null;
    parentComment: LedgerComment | null;
    content: string;
    isEdited: boolean;
}
