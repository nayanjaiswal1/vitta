import { AIProvider } from '@database/entities';
export declare class ModelParametersDto {
    temperature?: number;
    maxTokens?: number;
    topP?: number;
    frequencyPenalty?: number;
    presencePenalty?: number;
    systemPrompt?: string;
}
export declare class FeaturesDto {
    emailParsing?: boolean;
    categorization?: boolean;
    insights?: boolean;
    chat?: boolean;
}
export declare class CreateAiConfigDto {
    provider: AIProvider;
    model?: string;
    apiKey?: string;
    apiEndpoint?: string;
    timeout?: number;
    modelParameters?: ModelParametersDto;
    features?: FeaturesDto;
    isActive?: boolean;
}
export declare class UpdateAiConfigDto {
    provider?: AIProvider;
    model?: string;
    apiKey?: string;
    apiEndpoint?: string;
    timeout?: number;
    modelParameters?: ModelParametersDto;
    features?: FeaturesDto;
    isActive?: boolean;
}
