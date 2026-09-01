import { ConfigService } from '@nestjs/config';
export declare class SmsService {
    private configService;
    private readonly logger;
    private twilioClient;
    private fromNumber;
    private isEnabled;
    constructor(configService: ConfigService);
    sendSms(to: string, message: string): Promise<boolean>;
    sendVerificationCode(phone: string, code: string): Promise<boolean>;
    sendLoginCode(phone: string, code: string): Promise<boolean>;
    private maskPhoneNumber;
    get isSmsEnabled(): boolean;
}
