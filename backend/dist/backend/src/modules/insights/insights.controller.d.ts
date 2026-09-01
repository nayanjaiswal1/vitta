import { InsightsService } from './insights.service';
import { InsightsOptionsDto } from './dto/insights-options.dto';
import { InsightsResponseDto } from './dto/insights-response.dto';
export declare class InsightsController {
    private readonly insightsService;
    constructor(insightsService: InsightsService);
    getAllInsights(req: any, options: InsightsOptionsDto): Promise<InsightsResponseDto>;
    getSpendingInsights(req: any, options: InsightsOptionsDto): Promise<{
        insights: import("./dto/insights-response.dto").InsightDto[];
        count: number;
        period: {
            startDate: string;
            endDate: string;
        };
    }>;
    getBudgetInsights(req: any): Promise<{
        insights: import("./dto/insights-response.dto").InsightDto[];
        count: number;
    }>;
    getSavingsOpportunities(req: any, options: InsightsOptionsDto): Promise<{
        insights: import("./dto/insights-response.dto").InsightDto[];
        opportunities: import("./dto/insights-response.dto").SavingsOpportunityDto[];
        totalPotentialSavings: number;
        count: {
            insights: number;
            opportunities: number;
        };
    }>;
    getAnomalies(req: any, options: InsightsOptionsDto): Promise<{
        anomalies: import("./dto/insights-response.dto").InsightDto[];
        count: number;
        period: {
            startDate: string;
            endDate: string;
        };
    }>;
    getCategoryTrends(req: any): Promise<{
        trends: import("./dto/insights-response.dto").CategoryTrendDto[];
        insights: import("./dto/insights-response.dto").InsightDto[];
        count: {
            trends: number;
            insights: number;
        };
    }>;
    getFinancialHealth(req: any): Promise<import("./dto/insights-response.dto").FinancialHealthDto>;
    getPredictions(req: any): Promise<any>;
    generateInsights(req: any, options: InsightsOptionsDto): Promise<InsightsResponseDto>;
}
