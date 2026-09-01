export declare enum EmailClassification {
    BANK_TRANSACTION = "BANK_TRANSACTION",
    MERCHANT_ORDER = "MERCHANT_ORDER",
    IGNORE = "IGNORE"
}
export interface ParsedTransaction {
    amount: number;
    currency: string;
    date: string;
    description: string;
    merchant?: string;
    type: 'income' | 'expense';
    confidence: number;
}
export interface ParsedOrder {
    orderId?: string;
    amount?: number;
    items?: string[];
    trackingNumber?: string;
}
export declare class EmailClassificationService {
    private readonly logger;
    classify(from: string, subject: string, body: string): EmailClassification;
    private isBankTransaction;
    private isMerchantOrder;
    parseBankTransaction(from: string, subject: string, body: string): Promise<ParsedTransaction | null>;
    parseMerchantOrder(_from: string, _subject: string, body: string): Promise<ParsedOrder | null>;
    private extractAmount;
    private extractCurrency;
    private extractDate;
    private extractMerchant;
    private extractDescription;
    private determineType;
    private calculateConfidence;
    private extractOrderId;
    private extractItems;
    private extractTracking;
}
