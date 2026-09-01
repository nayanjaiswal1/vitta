import { ConfigService } from '@nestjs/config';
export declare class MailService {
    private readonly configService;
    private readonly logger;
    private transporter;
    constructor(configService: ConfigService);
    private initializeTransporter;
    sendMail(options: {
        to: string;
        subject: string;
        html?: string;
        text?: string;
    }): Promise<void>;
    sendPasswordResetEmail(to: string, resetToken: string, firstName: string): Promise<any>;
    sendWelcomeEmail(to: string, firstName: string): Promise<any>;
    sendVerificationEmail(to: string, verificationToken: string, firstName: string): Promise<any>;
    private getEmailVerificationTemplate;
    private getPasswordResetTemplate;
    private getWelcomeTemplate;
    sendScheduledReport(to: string, firstName: string, reportData: {
        reportName: string;
        period: string;
        summary: string;
        attachmentUrl?: string;
    }): Promise<any>;
    sendInvitation(to: string, inviterName: string, invitationDetails: {
        invitationType: string;
        invitationToken: string;
        groupName?: string;
        expiresAt: Date;
    }): Promise<any>;
    private getScheduledReportTemplate;
    private getInvitationTemplate;
}
