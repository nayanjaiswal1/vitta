import { UserSetting as UserSettings } from '@database/entities';
export declare class GmailService {
    private readonly logger;
    private readonly rateLimiter;
    private readonly breaker;
    constructor();
    fetchMessages(accessToken: string, query: string, maxResults?: number, pageToken?: string): Promise<{
        messages: any[];
        nextPageToken?: string;
    }>;
    private callGmailAPI;
    getMessage(accessToken: string, messageId: string): Promise<any>;
    getHistory(accessToken: string, startHistoryId: string, historyTypes?: string[]): Promise<any>;
    buildSearchQuery(settings: UserSettings | null, lastSyncDate?: Date): string;
    private getDefaultSenderFilter;
    private formatDate;
    private getCurrentMonthStart;
    extractEmailParts(gmailMessage: any): {
        from: string;
        subject: string;
        body: string;
        date: Date;
        to: string;
    };
}
