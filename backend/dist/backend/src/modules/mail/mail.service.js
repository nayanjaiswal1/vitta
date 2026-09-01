"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var MailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MailService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const nodemailer = __importStar(require("nodemailer"));
let MailService = MailService_1 = class MailService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(MailService_1.name);
        this.initializeTransporter();
    }
    initializeTransporter() {
        const mailHost = this.configService.get('MAIL_HOST');
        const mailPort = this.configService.get('MAIL_PORT');
        const mailUser = this.configService.get('MAIL_USER');
        const mailPassword = this.configService.get('MAIL_PASSWORD');
        if (!mailHost || !mailUser || !mailPassword) {
            const missing = ['MAIL_HOST', 'MAIL_USER', 'MAIL_PASSWORD'].filter((key) => !this.configService.get(key));
            this.logger.warn(`Mail configuration incomplete (${missing.join(', ')} missing). ` +
                'Email sending is disabled until these environment variables are set.');
            return;
        }
        this.transporter = nodemailer.createTransport({
            host: mailHost,
            port: mailPort,
            secure: mailPort === 465,
            auth: {
                user: mailUser,
                pass: mailPassword,
            },
        });
        this.logger.log(`Mail service initialized with ${mailHost}:${mailPort}`);
    }
    async sendMail(options) {
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to: options.to,
            subject: options.subject,
            html: options.html,
            text: options.text,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Email would be sent to: ${options.to}\n` + `Subject: ${options.subject}`);
                return;
            }
            await this.transporter.sendMail(mailOptions);
            this.logger.log(`Email sent successfully to ${options.to}: ${options.subject}`);
        }
        catch (error) {
            this.logger.error(`Failed to send email to ${options.to}:`, error);
            throw error;
        }
    }
    async sendPasswordResetEmail(to, resetToken, firstName) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to,
            subject: 'Password Reset Request - FMS',
            html: this.getPasswordResetTemplate(firstName, resetUrl),
            text: `Hello ${firstName},\n\nYou requested a password reset. Click the link below to reset your passwordHash:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nFMS Team`,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Password reset email would be sent to: ${to}\n` + `Reset URL: ${resetUrl}`);
                return { messageId: 'dev-mode', resetUrl };
            }
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Password reset email sent to ${to}: ${info.messageId}`);
            return info;
        }
        catch (error) {
            this.logger.error(`Failed to send password reset email to ${to}:`, error);
            throw new Error('Failed to send password reset email');
        }
    }
    async sendWelcomeEmail(to, firstName) {
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to,
            subject: 'Welcome to FMS!',
            html: this.getWelcomeTemplate(firstName),
            text: `Hello ${firstName},\n\nWelcome to FMS! We're excited to have you on board.\n\nBest regards,\nFMS Team`,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Welcome email would be sent to: ${to}`);
                return { messageId: 'dev-mode' };
            }
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Welcome email sent to ${to}: ${info.messageId}`);
            return info;
        }
        catch (error) {
            this.logger.error(`Failed to send welcome email to ${to}:`, error);
            return null;
        }
    }
    async sendVerificationEmail(to, verificationToken, firstName) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        const verificationUrl = `${frontendUrl}/verify-email?token=${verificationToken}`;
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to,
            subject: 'Verify Your Email Address - FMS',
            html: this.getEmailVerificationTemplate(firstName, verificationUrl),
            text: `Hello ${firstName},\n\nThank you for registering with FMS! Please verify your email address by clicking the link below:\n\n${verificationUrl}\n\nThis link will expire in 24 hours.\n\nIf you didn't create an account, please ignore this email.\n\nBest regards,\nFMS Team`,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Email verification would be sent to: ${to}\n` +
                    `Verification URL: ${verificationUrl}`);
                return { messageId: 'dev-mode', verificationUrl };
            }
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Email verification sent to ${to}: ${info.messageId}`);
            return info;
        }
        catch (error) {
            this.logger.error(`Failed to send email verification to ${to}:`, error);
            throw new Error('Failed to send email verification');
        }
    }
    getEmailVerificationTemplate(firstName, verificationUrl) {
        return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 30px; }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .warning { color: #dc2626; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Verify Your Email Address</h1>
    </div>
    <div class="content">
      <p>Hello ${firstName},</p>
      <p>Thank you for creating an account with FMS! To get started, please verify your email address by clicking the button below:</p>
      <div style="text-align: center;">
        <a href="${verificationUrl}" class="button">Verify Email Address</a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all; color: #4F46E5;">${verificationUrl}</p>
      <p class="warning">⚠️ This link will expire in 24 hours.</p>
      <p>If you didn't create an account with FMS, please ignore this email.</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FMS. All rights reserved.</p>
      <p>This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    }
    getPasswordResetTemplate(firstName, resetUrl) {
        return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 30px; }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .warning { color: #dc2626; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Password Reset Request</h1>
    </div>
    <div class="content">
      <p>Hello ${firstName},</p>
      <p>You requested a password reset for your FMS account. Click the button below to reset your passwordHash:</p>
      <div style="text-align: center;">
        <a href="${resetUrl}" class="button">Reset Password</a>
      </div>
      <p>Or copy and paste this link into your browser:</p>
      <p style="word-break: break-all; color: #4F46E5;">${resetUrl}</p>
      <p class="warning">⚠️ This link will expire in 1 hour.</p>
      <p>If you didn't request this password reset, please ignore this email or contact support if you have concerns.</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FMS. All rights reserved.</p>
      <p>This is an automated email. Please do not reply.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    }
    getWelcomeTemplate(firstName) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 30px; }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .feature-list { list-style: none; padding: 0; }
    .feature-list li { padding: 8px 0; }
    .feature-list li:before { content: "✓ "; color: #4F46E5; font-weight: bold; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Welcome to FMS!</h1>
    </div>
    <div class="content">
      <p>Hello ${firstName},</p>
      <p>Welcome to your Financial Management System! We're excited to help you take control of your finances.</p>
      <p>Here's what you can do with FMS:</p>
      <ul class="feature-list">
        <li>Track transactions across multiple accounts</li>
        <li>Set and monitor budgets</li>
        <li>Analyze spending patterns with AI insights</li>
        <li>Manage investments and net worth</li>
        <li>Split expenses with groups</li>
      </ul>
      <div style="text-align: center;">
        <a href="${frontendUrl}" class="button">Get Started</a>
      </div>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FMS. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    }
    async sendScheduledReport(to, firstName, reportData) {
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to,
            subject: `Your Scheduled Report: ${reportData.reportName}`,
            html: this.getScheduledReportTemplate(firstName, reportData),
            text: `Hello ${firstName},\n\nYour scheduled report "${reportData.reportName}" for ${reportData.period} is ready.\n\n${reportData.summary}\n\nBest regards,\nFMS Team`,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Scheduled report email would be sent to: ${to}`);
                return { messageId: 'dev-mode' };
            }
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Scheduled report email sent to ${to}: ${info.messageId}`);
            return info;
        }
        catch (error) {
            this.logger.error(`Failed to send scheduled report email to ${to}:`, error);
            throw new Error('Failed to send scheduled report email');
        }
    }
    async sendInvitation(to, inviterName, invitationDetails) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        const invitationUrl = `${frontendUrl}/invitations/accept?token=${invitationDetails.invitationToken}`;
        const from = this.configService.get('MAIL_FROM') || 'noreply@fms.com';
        const mailOptions = {
            from,
            to,
            subject: `You're invited to join ${invitationDetails.groupName || 'FMS'}`,
            html: this.getInvitationTemplate(inviterName, invitationUrl, invitationDetails),
            text: `Hello,\n\n${inviterName} has invited you to join ${invitationDetails.groupName || 'FMS'}.\n\nClick the link below to accept:\n\n${invitationUrl}\n\nThis invitation will expire on ${invitationDetails.expiresAt.toLocaleString()}.\n\nBest regards,\nFMS Team`,
        };
        try {
            if (!this.transporter) {
                this.logger.log(`[DEV] Invitation email would be sent to: ${to}\n` + `Invitation URL: ${invitationUrl}`);
                return { messageId: 'dev-mode', invitationUrl };
            }
            const info = await this.transporter.sendMail(mailOptions);
            this.logger.log(`Invitation email sent to ${to}: ${info.messageId}`);
            return info;
        }
        catch (error) {
            this.logger.error(`Failed to send invitation email to ${to}:`, error);
            throw new Error('Failed to send invitation email');
        }
    }
    getScheduledReportTemplate(firstName, reportData) {
        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:5173';
        return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 30px; }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .report-box {
      background-color: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
    }
    .report-period { color: #666; font-size: 14px; margin-bottom: 10px; }
    .report-summary { margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>📊 Your Scheduled Report</h1>
    </div>
    <div class="content">
      <p>Hello ${firstName},</p>
      <p>Your scheduled report is ready for review.</p>
      <div class="report-box">
        <h2 style="margin-top: 0; color: #4F46E5;">${reportData.reportName}</h2>
        <div class="report-period">Period: ${reportData.period}</div>
        <div class="report-summary">
          <h3>Summary:</h3>
          <p>${reportData.summary}</p>
        </div>
      </div>
      <div style="text-align: center;">
        <a href="${frontendUrl}/reports" class="button">View Full Report</a>
      </div>
      ${reportData.attachmentUrl
            ? `<p style="text-align: center; margin-top: 20px;"><a href="${reportData.attachmentUrl}">Download Report PDF</a></p>`
            : ''}
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FMS. All rights reserved.</p>
      <p>You're receiving this email because you subscribed to scheduled reports.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    }
    getInvitationTemplate(inviterName, invitationUrl, invitationDetails) {
        return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #4F46E5; color: white; padding: 20px; text-align: center; }
    .content { background-color: #f9f9f9; padding: 30px; }
    .button {
      display: inline-block;
      padding: 12px 24px;
      background-color: #4F46E5;
      color: white;
      text-decoration: none;
      border-radius: 5px;
      margin: 20px 0;
    }
    .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
    .invitation-box {
      background-color: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      padding: 20px;
      margin: 20px 0;
      text-align: center;
    }
    .inviter { font-size: 18px; font-weight: bold; color: #4F46E5; }
    .expires { color: #dc2626; font-size: 14px; margin-top: 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🎉 You've Been Invited!</h1>
    </div>
    <div class="content">
      <p>Hello,</p>
      <div class="invitation-box">
        <p class="inviter">${inviterName}</p>
        <p>has invited you to join</p>
        <h2 style="margin: 10px 0; color: #4F46E5;">${invitationDetails.groupName || 'FMS'}</h2>
      </div>
      <p>Accept this invitation to start collaborating on ${invitationDetails.invitationType}.</p>
      <div style="text-align: center;">
        <a href="${invitationUrl}" class="button">Accept Invitation</a>
      </div>
      <p style="text-align: center; margin-top: 20px; word-break: break-all; color: #666; font-size: 14px;">
        Or copy and paste this link:<br/>
        ${invitationUrl}
      </p>
      <p class="expires">⏰ This invitation expires on ${invitationDetails.expiresAt.toLocaleString()}</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} FMS. All rights reserved.</p>
      <p>If you weren't expecting this invitation, you can safely ignore this email.</p>
    </div>
  </div>
</body>
</html>
    `.trim();
    }
};
exports.MailService = MailService;
exports.MailService = MailService = MailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], MailService);
//# sourceMappingURL=mail.service.js.map