import { BaseEntity } from '../common/base.entity';
export declare class DeletedUser extends BaseEntity {
    originalUserId: string;
    reason: string | null;
    encryptedMetadata: string | null;
    deletedAt: Date;
}
