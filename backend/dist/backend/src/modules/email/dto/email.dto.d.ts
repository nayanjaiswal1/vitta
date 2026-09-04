import { EmailProvider } from '@database/entities';
export declare class ConnectEmailDto {
    provider: EmailProvider;
    email: string;
    accessToken: string;
    refreshToken?: string;
    tokenExpiresAt?: Date;
}
export declare class SyncEmailDto {
    connectionId?: string;
    daysBack?: number;
    autoExtract?: boolean;
}
export declare class EmailPreferencesDto {
    autoSync?: boolean;
    syncIntervalMinutes?: number;
    notifyOnNewTransactions?: boolean;
    keywords?: string[];
    parseTransactions?: boolean;
    parseOrders?: boolean;
    filterSenders?: string[];
    filterLabels?: string[];
}
