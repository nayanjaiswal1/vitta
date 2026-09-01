import { BaseEntity } from '../common/base.entity';
import { ApiTokenScope } from './enums';
import { User } from './user.entity';
export declare class ApiToken extends BaseEntity {
    userId: string;
    user: User;
    name: string;
    tokenPrefix: string;
    tokenHash: string;
    scopes: ApiTokenScope[];
    expiresAt: Date | null;
    revokedAt: Date | null;
    lastUsedAt: Date | null;
    lastUsedIp: string | null;
}
