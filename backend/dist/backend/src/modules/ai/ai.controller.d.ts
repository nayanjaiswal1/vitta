import { AiService } from './ai.service';
import { AiCategorizationFeedbackService, SubmitFeedbackDto } from './ai-categorization-feedback.service';
import { AutoCategorizeDto, ParseReceiptDto, DetectDuplicatesDto, GenerateInsightsDto, NaturalLanguageQueryDto, SmartSuggestionsDto, GenerateBudgetDto } from './dto/ai.dto';
import { CreateAiConfigDto, UpdateAiConfigDto } from './dto/ai-config.dto';
import { AiProviderService } from './ai-provider.service';
export declare class AiController {
    private readonly aiService;
    private readonly feedbackService;
    private readonly aiProviderService;
    constructor(aiService: AiService, feedbackService: AiCategorizationFeedbackService, aiProviderService: AiProviderService);
    autoCategorize(userId: string, dto: AutoCategorizeDto): Promise<{
        suggestedCategory: string;
        categoryId: string;
        confidence: string;
    }>;
    autoCategorBulk(userId: string, dto: {
        transactions: AutoCategorizeDto[];
    }): Promise<{
        results: ({
            suggestedCategory: string;
            categoryId: string;
            confidence: string;
            success: boolean;
            error?: undefined;
        } | {
            success: boolean;
            error: any;
        })[];
    }>;
    parseReceipt(dto: ParseReceiptDto): Promise<{
        success: boolean;
        data: Record<string, unknown>;
    }>;
    detectDuplicates(userId: string, dto: DetectDuplicatesDto): Promise<{
        totalGroups: number;
        groups: {
            transactions: {
                id: string;
                description: string;
                amount: number;
                date: Date;
                accountId: string;
                accountName: string;
                categoryId: string;
                categoryName: string;
                confidence: number;
            }[];
            confidence: number;
        }[];
    }>;
    generateInsights(userId: string, dto: GenerateInsightsDto): Promise<{
        period: {
            startDate: string;
            endDate: string;
        };
        summary: {
            income: number;
            expenses: number;
            netCashFlow: number;
            savingsRate: number;
        };
        insights: string[];
        generatedAt: string;
    }>;
    processQuery(userId: string, dto: NaturalLanguageQueryDto): Promise<{
        query: string;
        answer: string;
        contextUsed: {
            transactionCount: number;
            dateRange: {
                from: string;
                to: string;
            };
        };
    }>;
    getSmartSuggestions(userId: string, dto: SmartSuggestionsDto): Promise<{
        suggestions: string[];
        analysisDate: string;
        periodAnalyzed: {
            from: string;
            to: string;
        };
    }>;
    generateBudget(userId: string, dto: GenerateBudgetDto): Promise<{
        success: boolean;
        income: number;
        fixedExpenses: {
            savings: number;
            debt: number;
            regular: number;
            total: number;
        };
        availableForBudgets: number;
        budgets: any[];
        summary: unknown;
        recommendations: unknown;
        generatedAt: string;
    }>;
    submitCategorizationFeedback(userId: string, dto: SubmitFeedbackDto): Promise<import("../../database/entities").AiCategorizationFeedback>;
    getCategorizationFeedback(userId: string, limit?: number): Promise<import("../../database/entities").AiCategorizationFeedback[]>;
    getFeedbackStats(userId: string): Promise<{
        total: number;
        accepted: number;
        rejected: number;
        corrected: number;
        accuracy: number;
        categoryStats: {
            categoryId: string;
            accuracy: number;
            totalSuggestions: number;
        }[];
    }>;
    getCategorizationPatterns(userId: string): Promise<any[]>;
    getUserAiConfig(userId: string): Promise<import("../../database/entities").AiConfig>;
    createOrUpdateAiConfig(userId: string, dto: CreateAiConfigDto): Promise<import("../../database/entities").AiConfig>;
    updateAiConfig(userId: string, dto: UpdateAiConfigDto): Promise<import("../../database/entities").AiConfig>;
    testAiConfig(userId: string): Promise<{
        success: boolean;
        message: string;
        models?: string[];
    }>;
    getAvailableModels(userId: string): Promise<{
        models: string[];
    }>;
}
