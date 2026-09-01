import { User } from '@/database/entities/user.entity';
export interface PasswordCandidate {
    password: string;
    likelihood: number;
    source: string;
}
export declare class PasswordGeneratorService {
    private readonly logger;
    generateCommonPasswords(user: User, accountName?: string, dateOfBirth?: Date): PasswordCandidate[];
    private generateDobVariations;
    private capitalize;
    isValidPassword(password: string): boolean;
}
