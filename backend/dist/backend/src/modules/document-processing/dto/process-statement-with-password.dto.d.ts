import { DocumentProcessingProvider } from '@database/entities';
export declare enum StatementProcessingMethod {
    AUTO = "auto",
    REGEX = "regex",
    AI = "ai"
}
export declare class ProcessStatementWithPasswordDto {
    password?: string;
    rememberPassword?: boolean;
    accountId?: string;
    autoGeneratePasswords?: boolean;
    processingMethod?: StatementProcessingMethod;
    aiProvider?: DocumentProcessingProvider.OPENAI | DocumentProcessingProvider.GEMINI;
    storeTrainingData?: boolean;
    passwordHints?: string[];
    overrideWrongAccount?: boolean;
}
export declare class RetryStatementPasswordDto {
    passwordHash: string;
    rememberPassword?: boolean;
}
export declare class StatementPasswordAttemptResult {
    success: boolean;
    attemptsCount: number;
    passwordUsed?: string;
    error?: string;
}
