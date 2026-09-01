import { SoftDeletableEntity } from '../common/base.entity';
import { EmailConnectionStatus, EmailProvider } from './enums';
import { User } from './user.entity';
export interface EmailConnectionPreferences {
    syncIntervalMinutes?: number;
    parseTransactions?: boolean;
    parseOrders?: boolean;
    filterLabels?: string[];
    filterSenders?: string[];
    notifyOnNewTransactions?: boolean;
}
export declare class EmailConnection extends SoftDeletableEntity {
    userId: string;
    user: User;
    email: string;
    provider: EmailProvider;
    imapPassword: string | null;
    accessToken: string | null;
    refreshToken: string | null;
    tokenExpiresAt: Date | null;
    imapHost: string | null;
    imapPort: number | null;
    useTls: boolean;
    status: EmailConnectionStatus;
    errorMessage: string | null;
    lastSyncAt: Date | null;
    lastSyncHistoryId: string | null;
    transactionsExtracted: string;
    ordersExtracted: string;
    autoSync: boolean;
    preferences: EmailConnectionPreferences | null;
}
