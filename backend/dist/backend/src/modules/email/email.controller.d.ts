import { Queue } from 'bull';
import { EmailService } from './email.service';
import { ConnectEmailDto, SyncEmailDto, EmailPreferencesDto } from './dto/email.dto';
import { EmailParsingStatus } from '@database/entities';
import { EmailSyncJobData } from './processors/email-sync.processor';
export declare class EmailController {
    private readonly emailService;
    private readonly emailQueue;
    constructor(emailService: EmailService, emailQueue: Queue<EmailSyncJobData>);
    getGmailAuthUrl(): {
        authUrl: string;
    };
    handleGmailCallback(userId: string, code: string): Promise<import("@database/entities").EmailConnection>;
    connectEmail(userId: string, connectDto: ConnectEmailDto): Promise<import("@database/entities").EmailConnection>;
    getConnections(userId: string): Promise<import("@database/entities").EmailConnection[]>;
    disconnectEmail(userId: string, connectionId: string): Promise<import("@database/entities").EmailConnection>;
    syncEmails(userId: string, syncDto: SyncEmailDto): Promise<any>;
    updatePreferences(userId: string, connectionId: string, preferencesDto: EmailPreferencesDto): Promise<import("@database/entities").EmailConnection>;
    getSyncStatus(userId: string, connectionId: string): Promise<{
        connectionId: string;
        status: import("@database/entities").EmailConnectionStatus;
        lastSyncAt: Date;
        isActive: boolean;
        provider: import("@database/entities").EmailProvider;
        email: string;
    }>;
    listEmails(userId: string, connectionId?: string, parsingStatus?: EmailParsingStatus, hasTransactions?: string, limit?: string, offset?: string): Promise<{
        emails: import("@database/entities").EmailMessage[];
        total: number;
        limit: number;
        offset: number;
    }>;
    getEmail(userId: string, emailId: string): Promise<import("@database/entities").EmailMessage>;
    reparseEmail(userId: string, emailId: string): Promise<{
        success: boolean;
        message: string;
        email: import("@database/entities").EmailMessage;
    }>;
    updateParsedData(userId: string, emailId: string, updatedData: {
        transactions?: any[];
        orders?: any[];
    }): Promise<{
        success: boolean;
        message: string;
        email: import("@database/entities").EmailMessage;
    }>;
    deleteEmail(userId: string, emailId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
