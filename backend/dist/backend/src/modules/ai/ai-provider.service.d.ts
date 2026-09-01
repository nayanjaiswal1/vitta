import { Repository } from 'typeorm';
import { AiConfig } from '@database/entities';
import { OllamaService } from './ollama.service';
export interface ExtractedTransactionData {
    transactions: Array<{
        amount: number;
        currency?: string;
        date: string;
        description: string;
        merchant?: string;
        type: 'income' | 'expense';
        confidence: number;
    }>;
    orders: Array<{
        orderId?: string;
        amount?: number;
        items?: string[];
        trackingNumber?: string;
    }>;
}
export declare class AiProviderService {
    private aiConfigRepository;
    private ollamaService;
    private readonly logger;
    constructor(aiConfigRepository: Repository<AiConfig>, ollamaService: OllamaService);
    getOrCreateUserConfig(userId: string): Promise<AiConfig>;
    extractTransactionData(userId: string, emailContent: {
        from: string;
        subject: string;
        body: string;
        html?: string;
    }): Promise<ExtractedTransactionData>;
    private extractWithOpenAI;
    private extractWithOllama;
    private callOpenAI;
    private parseAIResponse;
    private updateUsageStats;
    updateConfig(userId: string, updates: Partial<AiConfig>): Promise<AiConfig>;
    getAvailableModels(userId: string): Promise<string[]>;
    testConfiguration(userId: string): Promise<{
        success: boolean;
        message: string;
        models?: string[];
    }>;
}
