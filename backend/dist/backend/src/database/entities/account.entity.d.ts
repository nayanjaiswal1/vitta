import { VersionedSoftDeletableEntity } from '../common/base.entity';
import { AccountReconciliationStatus, AccountType } from './enums';
import { User } from './user.entity';
export interface AccountStatementMetadata {
    lastUploadedAt?: string;
    lastStatementDate?: string;
    totalStatementsUploaded?: number;
    branchName?: string;
    branchCode?: string;
    accountTypeFromStatement?: string;
}
export declare class Account extends VersionedSoftDeletableEntity {
    userId: string;
    user: User;
    name: string;
    type: AccountType;
    balance: number;
    currency: string;
    accountNumberLast4: string | null;
    alternateAccountNumbers: string[];
    bankName: string | null;
    alternateBankNames: string[];
    ifscCode: string | null;
    swiftCode: string | null;
    iban: string | null;
    routingNumber: string | null;
    icon: string | null;
    color: string | null;
    isActive: boolean;
    includeInTotal: boolean;
    isPrimary: boolean;
    description: string | null;
    reconciliationStatus: AccountReconciliationStatus;
    lastReconciledAt: Date | null;
    lastReconciledBalance: number | null;
    statementPassword: string | null;
    isTemporary: boolean;
    tempAccountSource: string | null;
    linkedToAccountId: string | null;
    linkedToAccount: Account | null;
    linkedAccounts: Account[];
    matchingKeywords: string[];
    matchingConfidence: number;
    statementMetadata: AccountStatementMetadata | null;
}
