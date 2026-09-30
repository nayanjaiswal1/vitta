import { Repository } from 'typeorm';
import { Account, AccountType, Transaction } from '@database/entities';
import { AccountMatchingService } from '../accounts/account-matching.service';
import { TransactionsService } from '../transactions/transactions.service';
import { AppTx } from './statement-matcher';
import { ApplyStatementSyncDto } from './dto/apply-statement-sync.dto';
export interface SyncFailure {
    kind: 'create' | 'update' | 'delete';
    id: string;
    message: string;
}
export declare class StatementSyncService {
    private readonly accountRepository;
    private readonly transactionRepository;
    private readonly accountMatchingService;
    private readonly transactionsService;
    constructor(accountRepository: Repository<Account>, transactionRepository: Repository<Transaction>, accountMatchingService: AccountMatchingService, transactionsService: TransactionsService);
    getKit(userId: string): Promise<{
        prompt: string;
        jsonTemplate: {
            statements: {
                account: {
                    name: string;
                    accountNumberLast4: string;
                    bankName: string;
                };
                transactions: ({
                    date: string;
                    description: string;
                    amount: number;
                    type: string;
                    referenceNumber: string;
                } | {
                    date: string;
                    description: string;
                    amount: number;
                    type: string;
                    referenceNumber?: undefined;
                })[];
            }[];
        };
    }>;
    preview(userId: string, file: Express.Multer.File, accountOverrides: Record<string, string>): Promise<{
        fileName: string;
        statements: ({
            lines: {
                tx: import("./statement-format").StatementTx;
                match: any;
            }[];
            onlyInApp: any[];
            source: import("./statement-format").StatementAccountRef;
            account: {
                id: string;
                name: string;
                type: AccountType;
                currency: string;
            };
            matchReason: string;
            errors: import("./statement-format").RowError[];
        } | {
            lines: import("./statement-matcher").StatementMatch[];
            onlyInApp: AppTx[];
            source: import("./statement-format").StatementAccountRef;
            account: {
                id: string;
                name: string;
                type: AccountType;
                currency: string;
            };
            matchReason: string;
            errors: import("./statement-format").RowError[];
        })[];
        accounts: {
            id: string;
            name: string;
            type: AccountType;
        }[];
    }>;
    apply(userId: string, dto: ApplyStatementSyncDto): Promise<{
        created: number;
        updated: number;
        deleted: number;
        failures: SyncFailure[];
    }>;
    private syncableAccounts;
    private previewStatement;
    private resolveAccount;
}
