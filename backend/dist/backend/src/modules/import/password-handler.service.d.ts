import { User } from '@/database/entities/user.entity';
import { PasswordGeneratorService } from './password-generator.service';
export interface PasswordUnlockOptions {
    userPassword?: string;
    storedPassword?: string;
    passwordHints?: string[];
    user?: User;
    accountName?: string;
    enableAutoGeneration: boolean;
    maxAttempts?: number;
}
export interface PasswordUnlockResult {
    text: string;
    tables?: any[];
    numPages: number;
    passwordUsed?: string;
    attemptsCount: number;
    metadata?: any;
}
export declare class PasswordHandlerService {
    private readonly passwordGeneratorService;
    private readonly logger;
    constructor(passwordGeneratorService: PasswordGeneratorService);
    attemptUnlock(filePath: string, options: PasswordUnlockOptions): Promise<PasswordUnlockResult>;
    private buildPasswordList;
    private isPasswordError;
    private extractTableFromStructuredText;
    private extractTablesFromText;
    isValidPassword(password: string): boolean;
}
