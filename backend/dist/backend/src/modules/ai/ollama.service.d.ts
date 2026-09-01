import { ExtractedTransactionData } from './ai-provider.service';
export interface OllamaGenerateRequest {
    model: string;
    prompt: string;
    system?: string;
    temperature?: number;
    max_tokens?: number;
    stream?: boolean;
}
export interface OllamaGenerateResponse {
    model: string;
    created_at: string;
    response: string;
    done: boolean;
    context?: number[];
    total_duration?: number;
    load_duration?: number;
    prompt_eval_count?: number;
    eval_count?: number;
}
export interface OllamaChatMessage {
    role: 'system' | 'user' | 'assistant';
    content: string;
}
export interface OllamaChatRequest {
    model: string;
    messages: OllamaChatMessage[];
    temperature?: number;
    stream?: boolean;
}
export interface OllamaChatResponse {
    model: string;
    created_at: string;
    message: {
        role: string;
        content: string;
    };
    done: boolean;
    total_duration?: number;
    prompt_eval_count?: number;
    eval_count?: number;
}
export declare class OllamaService {
    private readonly logger;
    private client;
    constructor();
    configureClient(baseURL: string, timeout?: number): void;
    generate(request: OllamaGenerateRequest): Promise<string>;
    chat(request: OllamaChatRequest): Promise<string>;
    extractTransactionData(model: string, emailContent: {
        from: string;
        subject: string;
        body: string;
    }): Promise<ExtractedTransactionData>;
    healthCheck(): Promise<boolean>;
    listModels(): Promise<string[]>;
    pullModel(modelName: string): Promise<boolean>;
}
