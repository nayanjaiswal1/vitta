import { Job } from 'bull';
import { InsightsService } from './insights.service';
import { NotificationsService } from '../notifications/notifications.service';
export interface InsightsJobData {
    userId: string;
    type: 'daily' | 'weekly' | 'monthly';
    notifyUser?: boolean;
}
export declare class InsightsProcessor {
    private readonly insightsService;
    private readonly notificationsService;
    private readonly logger;
    constructor(insightsService: InsightsService, notificationsService: NotificationsService);
    handleDailyInsights(job: Job<InsightsJobData>): Promise<{
        success: boolean;
        insightsGenerated: number;
        importantInsights: number;
    }>;
    handleWeeklyInsights(job: Job<InsightsJobData>): Promise<{
        success: boolean;
        insightsGenerated: number;
    }>;
    handleMonthlyInsights(job: Job<InsightsJobData>): Promise<{
        success: boolean;
        insightsGenerated: number;
        healthScore: number;
        healthStatus: "excellent" | "good" | "fair" | "needs_improvement";
    }>;
    onActive(job: Job<InsightsJobData>): void;
    onComplete(job: Job<InsightsJobData>, result: any): void;
    onError(job: Job<InsightsJobData>, error: any): void;
}
