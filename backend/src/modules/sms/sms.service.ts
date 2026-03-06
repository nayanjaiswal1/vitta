import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as twilio from 'twilio';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private twilioClient: twilio.Twilio | null = null;
  private fromNumber: string;
  private isEnabled: boolean = false;

  constructor(private configService: ConfigService) {
    const accountSid = this.configService.get<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN');
    this.fromNumber = this.configService.get<string>('TWILIO_PHONE_NUMBER') || '';

    if (accountSid && authToken) {
      try {
        this.twilioClient = twilio(accountSid, authToken);
        this.isEnabled = true;
        this.logger.log('Twilio SMS service initialized successfully');
      } catch (error) {
        this.logger.warn('Failed to initialize Twilio client:', error);
      }
    } else {
      this.logger.warn(
        'Twilio credentials not configured. SMS service is disabled. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN to enable.',
      );
    }
  }

  async sendSms(to: string, message: string): Promise<boolean> {
    if (!this.isEnabled || !this.twilioClient) {
      this.logger.warn(`SMS would be sent to ${to}: ${message} (SMS disabled)`);
      return true;
    }

    try {
      await this.twilioClient.messages.create({
        body: message,
        from: this.fromNumber,
        to,
      });
      this.logger.log(`SMS sent successfully to ${this.maskPhoneNumber(to)}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to send SMS to ${this.maskPhoneNumber(to)}:`, error);
      return false;
    }
  }

  async sendVerificationCode(phone: string, code: string): Promise<boolean> {
    const message = `Your FMS verification code is: ${code}. This code expires in 10 minutes.`;
    return this.sendSms(phone, message);
  }

  async sendLoginCode(phone: string, code: string): Promise<boolean> {
    const message = `Your FMS login code is: ${code}. This code expires in 10 minutes. Don't share this code with anyone.`;
    return this.sendSms(phone, message);
  }

  private maskPhoneNumber(phone: string): string {
    if (phone.length <= 4) return '****';
    return phone.slice(0, -4).replace(/./g, '*') + phone.slice(-4);
  }

  get isSmsEnabled(): boolean {
    return this.isEnabled;
  }
}
