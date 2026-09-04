export declare class UpdateSettingsDto {
    locale?: string;
    timezone?: string;
    currency?: string;
    theme?: string;
    analyticsEnabled?: boolean;
    gmailIntegrationEnabled?: boolean;
    emailStartDate?: Date;
    emailEndDate?: Date;
    trackedSenderEmails?: string[];
    autoCreateTransactions?: boolean;
    notifyOnNewTransactions?: boolean;
    parsingPreferences?: {
        minConfidenceScore?: number;
        skipDuplicates?: boolean;
        defaultAccountId?: string;
        categories?: {
            [senderEmail: string]: string;
        };
    };
    monthlyIncome?: number;
    fixedExpenses?: string[];
}
export declare class ParsingPreferencesDto {
    minConfidenceScore?: number;
    skipDuplicates?: boolean;
    defaultAccountId?: string;
    categories?: {
        [senderEmail: string]: string;
    };
}
