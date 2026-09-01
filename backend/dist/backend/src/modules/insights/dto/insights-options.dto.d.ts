export declare enum InsightType {
    SPENDING = "spending",
    BUDGET = "budget",
    SAVINGS = "savings",
    ANOMALY = "anomaly",
    TREND = "trend",
    HEALTH = "health",
    PREDICTION = "prediction"
}
export declare class InsightsOptionsDto {
    startDate?: string;
    endDate?: string;
    types?: InsightType[];
    useAI?: boolean;
    includePredictions?: boolean;
}
