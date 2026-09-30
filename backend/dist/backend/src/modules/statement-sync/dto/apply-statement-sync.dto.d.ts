declare const TX_TYPES: readonly ["income", "expense"];
export declare class SyncCreateDto {
    accountId: string;
    date: string;
    description: string;
    amount: number;
    type: (typeof TX_TYPES)[number];
    referenceNumber?: string;
}
export declare class SyncUpdateDto {
    transactionId: string;
    date?: string;
    amount?: number;
    type?: (typeof TX_TYPES)[number];
}
export declare class ApplyStatementSyncDto {
    creates: SyncCreateDto[];
    updates: SyncUpdateDto[];
    deletes: string[];
    reconciledAccountIds: string[];
}
export {};
