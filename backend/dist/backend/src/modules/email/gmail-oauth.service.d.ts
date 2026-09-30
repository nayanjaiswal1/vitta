import { ConfigService } from '@nestjs/config';
import { gmail_v1 } from '@googleapis/gmail';
export declare class GmailOAuthService {
    private configService;
    private readonly logger;
    private oauth2Client;
    constructor(configService: ConfigService);
    getAuthUrl(): string;
    getTokensFromCode(code: string): Promise<{
        accessToken: string;
        refreshToken: string;
        expiresAt: Date;
        email: string;
    }>;
    refreshAccessToken(refreshToken: string): Promise<{
        accessToken: string;
        expiresAt: Date;
    }>;
    getGmailClient(accessToken: string): gmail_v1.Gmail;
    private sleep;
    private isQuotaExceededError;
    private withQuotaRetry;
    private fetchMessageDetails;
    fetchEmails(accessToken: string, options?: {
        maxResults?: number;
        query?: string;
        labelIds?: string[];
        pageToken?: string;
    }): Promise<{
        messages: any[];
        nextPageToken?: string;
        historyId?: string;
    }>;
    fetchEmailsSinceHistory(accessToken: string, historyId: string): Promise<{
        messages: any[];
        historyId?: string;
    }>;
    extractEmailBody(message: gmail_v1.Schema$Message): {
        text: string;
        html: string;
    };
    findPdfAttachments(message: gmail_v1.Schema$Message): {
        filename: string;
        attachmentId: string;
    }[];
    fetchAttachment(accessToken: string, messageId: string, attachmentId: string): Promise<Buffer>;
    extractHeaders(message: gmail_v1.Schema$Message): {
        from: string;
        to: string;
        subject: string;
        date: string;
        isBulkMail: boolean;
    };
}
