export interface TransactionSubTypeInfo {
    subType?: string;
    upiReferenceId?: string;
    vpa?: string;
}
export declare function detectTransactionSubType(description: string): TransactionSubTypeInfo;
