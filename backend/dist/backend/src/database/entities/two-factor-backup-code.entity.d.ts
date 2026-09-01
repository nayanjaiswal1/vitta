import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class TwoFactorBackupCode extends BaseEntity {
    userId: string;
    user: User;
    codeHash: string;
    consumedAt: Date | null;
}
