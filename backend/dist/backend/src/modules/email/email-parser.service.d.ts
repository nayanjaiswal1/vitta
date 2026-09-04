import { AiProviderService } from '@modules/ai/ai-provider.service';
export interface ParsedTransaction {
    description: string;
    amount: number;
    currency: string;
    date: string;
    type: 'income' | 'expense';
    category?: string;
    merchant?: string;
    confidence: number;
    metadata: {
        from: string;
        subject: string;
        extractedAt: string;
        source: 'email';
        orderNumber?: string;
        trackingNumber?: string;
    };
}
export interface ParsedOrder {
    orderNumber: string;
    merchant: string;
    totalAmount: number;
    orderDate: string;
    items: Array<{
        name: string;
        quantity: number;
        price: number;
    }>;
    trackingNumber?: string;
    deliveryDate?: string;
    metadata: {
        from: string;
        subject: string;
        extractedAt: string;
    };
}
export declare class EmailParserService {
    private readonly aiProviderService;
    private readonly logger;
    constructor(aiProviderService: AiProviderService);
    private readonly knownMerchants;
    parseTransactions(userId: string, from: string, subject: string, body: string, html: string): Promise<ParsedTransaction[]>;
    parseOrders(userId: string, from: string, subject: string, body: string, html: string): Promise<ParsedOrder[]>;
    private extractTextFromHtml;
    private isTransactionEmail;
    isStatementEmail(subject: string): boolean;
    private isOrderEmail;
    private extractTransactionsByPattern;
    private extractOrdersByPattern;
    private extractMerchant;
    private extractAmounts;
    private extractPrimaryAmount;
    private extractMerchantFromBody;
    private extractDates;
    private determineTransactionType;
    private extractOrderNumber;
    private extractTrackingNumber;
    private extractTransactionsWithAI;
}
