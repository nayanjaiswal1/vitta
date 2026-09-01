import { BaseEntity } from '../common/base.entity';
import { EmailConnection } from './email-connection.entity';
import { EmailParsingStatus } from './enums';
import { User } from './user.entity';
export declare class EmailMessage extends BaseEntity {
    userId: string;
    user: User;
    connectionId: string;
    connection: EmailConnection;
    messageId: string;
    threadId: string | null;
    fromAddress: string;
    toAddress: string | null;
    subject: string;
    emailDate: Date;
    textContent: string | null;
    htmlContent: string | null;
    headers: Record<string, string> | null;
    parsingStatus: EmailParsingStatus;
    parsedAt: Date | null;
    parseAttempts: number;
    parsingError: string | null;
    labels: string[];
    isStarred: boolean;
    isArchived: boolean;
    attachmentCount: number | null;
    bodySizeBytes: number | null;
    extractedTransactions: unknown[];
}
