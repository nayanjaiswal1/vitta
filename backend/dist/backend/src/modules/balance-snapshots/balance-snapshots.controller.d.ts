import { BalanceSnapshotsService } from './balance-snapshots.service';
import { UpsertBalanceSnapshotDto, BulkUpsertSnapshotDto, CalculateSnapshotsDto } from './dto/balance-snapshot.dto';
export declare class BalanceSnapshotsController {
    private readonly service;
    constructor(service: BalanceSnapshotsService);
    getMonthlyMatrix(userId: string, year: number, month: number): Promise<{
        accounts: {
            id: string;
            name: string;
            type: import("../../database/entities").AccountType;
            icon: string;
            color: string;
            currency: string;
        }[];
        dates: string[];
        snapshots: Record<string, Record<string, import("../../database/entities").AccountBalanceSnapshot>>;
    }>;
    upsertSnapshot(userId: string, dto: UpsertBalanceSnapshotDto): Promise<{
        snapshot: import("../../database/entities").AccountBalanceSnapshot;
        previousBalance: number;
        difference: number;
    }>;
    bulkUpsert(userId: string, dto: BulkUpsertSnapshotDto): Promise<any[]>;
    calculateFromTransactions(userId: string, dto: CalculateSnapshotsDto): Promise<{
        calculated: number;
        results: {
            accountId: string;
            date: string;
            balance: number;
        }[];
    }>;
}
