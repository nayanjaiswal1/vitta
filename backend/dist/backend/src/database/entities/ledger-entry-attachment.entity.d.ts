import { BaseEntity } from '../common/base.entity';
import { LedgerEntry } from './ledger-entry.entity';
import { User } from './user.entity';
export declare class LedgerEntryAttachment extends BaseEntity {
    entryId: string;
    entry: LedgerEntry;
    uploadedByUserId: string;
    uploadedByUser: User;
    fileUrl: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: string;
}
