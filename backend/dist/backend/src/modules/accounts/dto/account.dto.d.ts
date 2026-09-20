import { AccountType } from '../../../database/entities/enums';
export declare class CreateAccountDto {
    name: string;
    type: AccountType;
    balance: number;
    currency?: string;
    institution?: string;
    accountNumber?: string;
    description?: string;
    statementPassword?: string;
    ifscCode?: string;
    matchingKeywords?: string[];
}
export declare class UpdateAccountDto {
    name?: string;
    type?: AccountType;
    balance?: number;
    currency?: string;
    institution?: string;
    accountNumber?: string;
    description?: string;
    statementPassword?: string;
    ifscCode?: string;
}
