import { BaseEntity } from '../common/base.entity';
import { Transaction } from './transaction.entity';
import { User } from './user.entity';
export declare class TransactionAttachment extends BaseEntity {
    transactionId: string;
    transaction: Transaction;
    uploadedByUserId: string;
    uploadedByUser: User;
    fileUrl: string;
    fileName: string;
    mimeType: string;
    fileSizeBytes: string;
    sha256: string | null;
}
