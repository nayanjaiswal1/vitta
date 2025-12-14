import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter;

  constructor(private readonly configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const mailHost = this.configService.get<string>('MAIL_HOST');
    const mailPort = this.configService.get<number>('MAIL_PORT');
    const mailUser = this.configService.get<string>('MAIL_USER');
    const mailPassword = this.configService.get<string>('MAIL_PASSWORD');

    // In development, if no mail config is set, use ethereal for testing
    if (!mailHost || !mailUser || !mailPassword) {
      if (process.env.NODE_ENV !== 'production') {
        this.logger.warn(
          'Mail configuration not found. Using console logging for development. ' +
          'Set MAIL_HOST, MAIL_USER, and MAIL_PASSWORD to enable email sending.'
        );
        return;
      } else {
        throw new Error(
          'Mail configuration is required in production. ' +
          'Please set MAIL_HOST, MAIL_USER, and MAIL_PASSWORD environment variables.'
        );
      }
    }

    this.transporter = nodemailer.createTransport({
      host: mailHost,
      port: mailPort,
      secure: mailPort === 465, // true for 465, false for other ports
      auth: {
        user: mailUser,
        pass: mailPassword,
      },
    });

    this.logger.log(`Mail service initialized with ${mailHost}:${mailPort}`);
  }

  async sendPasswordResetEmail(to: string, resetToken: string, firstName: string) {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';
    const resetUrl = `${frontendUrl}/reset-password?token=${resetToken}`;
    const from = this.configService.get<string>('MAIL_FROM') || 'noreply@fms.com';

    const mailOptions = {
      from,
      to,
      subject: 'Password Reset Request - FMS',
      html: this.getPasswordResetTemplate(firstName, resetUrl),
      text: `Hello ${firstName},\n\nYou requested a password reset. Click the link below to reset your password:\n\n${resetUrl}\n\nThis link will expire in 1 hour.\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nFMS Team`,
    };

    try {
      if (!this.transporter) {
        // Development mode without mail config - just log
        this.logger.log(
          `[DEV] Password reset email would be sent to: ${to}\n` +
          `Reset URL: ${resetUrl}`
        );
        return { messageId: 'dev-mode', resetUrl }; // Return URL for development
      }

      const info = await this.transporter.sendMail(mailOptions);
      this.logger.log(`Password reset email sent to ${to}: ${info.messageId}`);
      return info;
    } catch (error) {
      this.logger.error(`Failed to send password reset email to ${to}:`, error);
      throw new Error('Failed to send password reset email');
    }
  }

  async sendWelcomeEmail(to: string, firstName: string) {
    const from = this.configService.get<string>('MAIL_FROM') || 'noreply@fms.com';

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
    } catch (error) {
      this.logger.error(`Failed to send welcome email to ${to}:`, error);
      // Don't throw - welcome email is not critical
      return null;
    }
  }

  private getPasswordResetTemplate(firstName: string, resetUrl: string): string {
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
      <p>You requested a password reset for your FMS account. Click the button below to reset your password:</p>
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

  private getWelcomeTemplate(firstName: string): string {
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:5173';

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
}
