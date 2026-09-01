import { ConfigService } from '@nestjs/config';
export interface OcrSpaceExtractionResult {
    extractedData: {
        merchantName?: string;
        amount?: number;
        currency?: string;
        date?: string;
        category?: string;
        items?: Array<{
            name: string;
            price: number;
            quantity?: number;
        }>;
        total?: number;
        tax?: number;
        tip?: number;
        paymentMethod?: string;
        rawText?: string;
    };
    confidence: number;
    processingTimeMs: number;
    tokensUsed?: number;
    cost: number;
}
export declare class OcrSpaceService {
    private configService;
    private readonly logger;
    private readonly apiKey;
    private readonly baseUrl;
    constructor(configService: ConfigService);
    isConfigured(): boolean;
    processDocument(_filePath: string, fileBuffer: Buffer, mimeType: string): Promise<OcrSpaceExtractionResult>;
    private callOcrSpaceApi;
    private extractText;
    private parseTextToStructuredData;
    private extractMerchantName;
    private extractDate;
    private extractAmounts;
    private extractCurrency;
    private extractCategory;
    private extractPaymentMethod;
    private extractLineItems;
    private parseAmount;
    private calculateConfidence;
}
