import { ConfigService } from '@nestjs/config';
export interface GeminiExtractionResult {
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
    };
    confidence: number;
    processingTimeMs: number;
    tokensUsed?: number;
    cost: number;
}
export declare class GeminiService {
    private configService;
    private readonly logger;
    private readonly apiKey;
    private readonly baseUrl;
    private readonly model;
    constructor(configService: ConfigService);
    isConfigured(): boolean;
    processDocument(_filePath: string, fileBuffer: Buffer, mimeType: string): Promise<GeminiExtractionResult>;
    private callGeminiAPI;
    private buildExtractionPrompt;
    private parseGeminiResponse;
    private parseAmount;
    private parseDate;
    private calculateConfidence;
}
