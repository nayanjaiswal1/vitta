import { Household } from './household.entity';
import { Transaction } from '@database/entities/transaction.entity';
import { User } from '@modules/auth/entities/user.entity';
export declare enum PrivacyRuleType {
    FULLY_HIDDEN = "FULLY_HIDDEN",
    MASKED_DETAILS = "MASKED_DETAILS",
    CATEGORY_ONLY = "CATEGORY_ONLY",
    TEMPORARY_HIDDEN = "TEMPORARY_HIDDEN"
}
export interface MaskingOptions {
    showCategory?: boolean;
    showDate?: boolean;
    showPartialAmount?: boolean;
    aliasDescription?: string;
}
export declare class TransactionPrivacyRule {
    id: string;
    transactionId: string;
    transaction: Transaction;
    householdId: string;
    household: Household;
    type: PrivacyRuleType;
    hiddenFrom: string[];
    hideDetails: boolean;
    maskingOptions: MaskingOptions | null;
    createdBy: string;
    creator: User;
    createdAt: Date;
    expiresAt: Date | null;
}
