import { Repository } from 'typeorm';
import { AccountBalanceSnapshot } from '@database/entities/account-balance-snapshot.entity';
import { Account } from '@database/entities';
import { Transaction } from '@database/entities';
import { UpsertBalanceSnapshotDto, BulkUpsertSnapshotDto } from './dto/balance-snapshot.dto';
export declare class BalanceSnapshotsService {
    private snapshotRepo;
    private accountRepo;
    private transactionRepo;
    constructor(snapshotRepo: Repository<AccountBalanceSnapshot>, accountRepo: Repository<Account>, transactionRepo: Repository<Transaction>);
    getMonthlyMatrix(userId: string, year: number, month: number): Promise<{
        accounts: {
            id: string;
            name: string;
            type: import("@database/entities").AccountType;
            icon: string;
            color: string;
            currency: string;
        }[];
        dates: string[];
        snapshots: Record<string, Record<string, AccountBalanceSnapshot>>;
    }>;
    upsertSnapshot(userId: string, dto: UpsertBalanceSnapshotDto): Promise<{
        snapshot: AccountBalanceSnapshot;
        previousBalance: number;
        difference: number;
    }>;
    bulkUpsert(userId: string, dto: BulkUpsertSnapshotDto): Promise<any[]>;
    calculateFromTransactions(userId: string, year: number, month: number): Promise<{
        calculated: number;
        results: {
            accountId: string;
            date: string;
            balance: number;
        }[];
    }>;
}
