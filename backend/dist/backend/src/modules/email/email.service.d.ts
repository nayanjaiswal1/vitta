import { Repository } from 'typeorm';
import { EmailConnection, EmailProvider, Transaction, Account, EmailMessage, EmailParsingStatus, EmailConnectionStatus, User } from '@database/entities';
import { ConnectEmailDto, SyncEmailDto, EmailPreferencesDto } from './dto/email.dto';
import { GmailOAuthService } from './gmail-oauth.service';
import { EmailParserService } from './email-parser.service';
import { EmailCategorizationService } from './email-categorization.service';
import { AiProviderService } from '@modules/ai/ai-provider.service';
import { MailService } from '../mail/mail.service';
import { BankStatementParserService } from '../import/bank-statement-parser.service';
export declare class EmailService {
    private emailConnectionRepository;
    private transactionRepository;
    private accountRepository;
    private emailMessageRepository;
    private userRepository;
    private gmailOAuthService;
    private emailParserService;
    private emailCategorizationService;
    private aiProviderService;
    private mailService;
    private bankStatementParserService;
    private readonly logger;
    constructor(emailConnectionRepository: Repository<EmailConnection>, transactionRepository: Repository<Transaction>, accountRepository: Repository<Account>, emailMessageRepository: Repository<EmailMessage>, userRepository: Repository<User>, gmailOAuthService: GmailOAuthService, emailParserService: EmailParserService, emailCategorizationService: EmailCategorizationService, aiProviderService: AiProviderService, mailService: MailService, bankStatementParserService: BankStatementParserService);
    send(options: {
        to: string;
        subject: string;
        template?: string;
        context?: Record<string, any>;
        html?: string;
        text?: string;
    }): Promise<void>;
    getGmailAuthUrl(): {
        authUrl: string;
    };
    connectEmail(userId: string, connectDto: ConnectEmailDto): Promise<EmailConnection>;
    handleOAuthCallback(userId: string, code: string): Promise<EmailConnection>;
    disconnectEmail(userId: string, connectionId: string): Promise<EmailConnection>;
    getConnections(userId: string): Promise<EmailConnection[]>;
    syncEmails(userId: string, syncDto: SyncEmailDto): Promise<{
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
        transactions: Transaction[];
        orders: any[];
        message?: undefined;
        connectionsProcessed?: undefined;
        results?: undefined;
    }>;
    private syncAllConnections;
    private processStatementAttachment;
    private saveEmailMessage;
    private updateEmailMessageWithParsedData;
    private ensureValidToken;
    private markTransactionAsSaved;
    private saveExtractedTransactions;
    private buildGmailQuery;
    updatePreferences(userId: string, connectionId: string, preferencesDto: EmailPreferencesDto): Promise<EmailConnection>;
    getSyncStatus(userId: string, connectionId: string): Promise<{
        connectionId: string;
        status: EmailConnectionStatus;
        lastSyncAt: Date;
        isActive: boolean;
        provider: EmailProvider;
        email: string;
    }>;
    private findConnection;
    listEmails(userId: string, options?: {
        connectionId?: string;
        parsingStatus?: EmailParsingStatus;
        hasTransactions?: boolean;
        limit?: number;
        offset?: number;
    }): Promise<{
        emails: EmailMessage[];
        total: number;
        limit: number;
        offset: number;
    }>;
    getEmail(userId: string, emailId: string): Promise<EmailMessage>;
    reparseEmail(userId: string, emailId: string): Promise<{
        success: boolean;
        message: string;
        email: EmailMessage;
    }>;
    updateParsedData(userId: string, emailId: string, updatedData: {
        transactions?: any[];
        orders?: any[];
    }): Promise<{
        success: boolean;
        message: string;
        email: EmailMessage;
    }>;
    deleteEmail(userId: string, emailId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    private calculateStringSimilarity;
    private levenshteinDistance;
}
