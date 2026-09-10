import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class McpAuthCode extends BaseEntity {
    codeHash: string;
    clientId: string;
    userId: string;
    user: User;
    redirectUri: string;
    codeChallenge: string;
    scopes: string[];
    expiresAt: Date;
    usedAt: Date | null;
}
