import { DashboardService } from './dashboard.service';
export declare class DashboardController {
    private readonly dashboardService;
    constructor(dashboardService: DashboardService);
    getCategoryStats(req: Record<string, unknown>, startDate?: string, endDate?: string): Promise<import("./dashboard.service").CategoryStat[]>;
    getBills(req: any): Promise<import("./dashboard.service").Bill[]>;
    getGoals(req: any): Promise<import("./dashboard.service").Goal[]>;
    getCashFlow(req: Record<string, unknown>, period?: 'week' | 'month' | 'year'): Promise<import("./dashboard.service").CashFlowData[]>;
    getDashboardSummary(req: any): Promise<{
        categoryStats: import("./dashboard.service").CategoryStat[];
        bills: import("./dashboard.service").Bill[];
        goals: import("./dashboard.service").Goal[];
        cashFlow: import("./dashboard.service").CashFlowData[];
        summary: {
            totalIncome: number;
            totalExpenses: number;
            netSavings: number;
            savingsRate: number;
        };
    }>;
}
