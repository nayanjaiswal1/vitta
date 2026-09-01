import { PrivacyRuleType, MaskingOptions } from '../entities/transaction-privacy-rule.entity';
export declare class CreatePrivacyRuleDto {
    transactionId: string;
    type: PrivacyRuleType;
    hiddenFrom: string[];
    hideDetails?: boolean;
    maskingOptions?: MaskingOptions;
    expiresAt?: Date;
}
