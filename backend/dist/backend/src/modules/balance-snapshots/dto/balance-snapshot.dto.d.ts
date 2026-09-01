export declare class UpsertBalanceSnapshotDto {
    accountId: string;
    date: string;
    balance: number;
    notes?: string;
}
export declare class BulkUpsertSnapshotDto {
    snapshots: UpsertBalanceSnapshotDto[];
}
export declare class CalculateSnapshotsDto {
    year: number;
    month: number;
}
