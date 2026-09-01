import { Job } from 'bull';
import { EmailService } from '../email.service';
import { Repository } from 'typeorm';
import { EmailConnection } from '@database/entities';
import { NotificationsService } from '@modules/notifications/notifications.service';
import { MetricsService } from '@common/services/metrics.service';
export interface EmailSyncJobData {
    userId: string;
    connectionId?: string;
    notifyUser?: boolean;
}
export declare class EmailSyncProcessor {
    private readonly emailService;
    private emailConnectionRepository;
    private readonly notificationsService;
    private readonly metrics?;
    private readonly logger;
    constructor(emailService: EmailService, emailConnectionRepository: Repository<EmailConnection>, notificationsService: NotificationsService, metrics?: MetricsService);
    handleEmailSync(job: Job<EmailSyncJobData>): Promise<{
        success: boolean;
        connectionsProcessed: number;
        totalEmailsProcessed: number;
        totalTransactionsSaved: number;
        results: any[];
        notifyUser: boolean;
    } | {
        success: boolean;
        message: string;
        connectionsProcessed: number;
    }>;
    handleSingleConnectionSync(job: Job<EmailSyncJobData>): Promise<{
        success: boolean;
        emailsProcessed: number;
        transactionsSaved: number;
        message: string;
        connectionsProcessed: number;
        results: any[];
        transactionsExtracted?: undefined;
        ordersExtracted?: undefined;
        transactions?: undefined;
        orders?: undefined;
    } | {
        success: boolean;
        emailsProcessed: any;
        transactionsExtracted: number;
        transactionsSaved: number;
        ordersExtracted: number;
        transactions: import("@database/entities").Transaction[];
        orders: any[];
        message?: undefined;
        connectionsProcessed?: undefined;
        results?: undefined;
    }>;
}
