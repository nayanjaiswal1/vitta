import { BaseEntity } from '../common/base.entity';
import { OAuthProvider } from './enums';
import { User } from './user.entity';
export declare class OAuthConnection extends BaseEntity {
    userId: string;
    user: User;
    provider: OAuthProvider;
    email: string;
    providerAccountId: string | null;
    accessToken: string | null;
    refreshToken: string | null;
    tokenExpiresAt: Date | null;
    scopes: string[];
    isActive: boolean;
    lastSyncedAt: Date | null;
    metadata: Record<string, unknown> | null;
}
