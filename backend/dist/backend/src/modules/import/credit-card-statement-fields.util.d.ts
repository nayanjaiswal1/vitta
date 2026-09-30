export declare function extractCardNumber(text: string): string | undefined;
export declare function detectIssuer(text: string): string | undefined;
export declare function extractStatementPeriod(text: string): {
    from: string;
    to: string;
} | undefined;
export declare function extractLabeledAmount(text: string, label: RegExp): number | undefined;
export declare function extractPaymentDueDate(text: string): string | undefined;
export declare function parseAmount(amountStr: string): number;
