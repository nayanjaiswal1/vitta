import { BaseEntity } from '../common/base.entity';
import { PhoneVerificationKind } from './enums';
import { User } from './user.entity';
export declare class PhoneVerification extends BaseEntity {
    phone: string;
    codeHash: string;
    kind: PhoneVerificationKind;
    attempts: number;
    verified: boolean;
    expiresAt: Date;
    userId: string | null;
    user: User | null;
}
