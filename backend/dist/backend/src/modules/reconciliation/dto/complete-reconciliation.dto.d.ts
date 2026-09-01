export declare class AdjustmentDto {
    type: string;
    amount: number;
    reason: string;
}
export declare class CompleteReconciliationDto {
    notes?: string;
    adjustments?: AdjustmentDto[];
}
export declare class AdjustBalanceDto {
    amount: number;
    reason: string;
}
