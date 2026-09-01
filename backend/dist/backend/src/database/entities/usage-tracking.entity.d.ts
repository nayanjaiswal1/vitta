import { BaseEntity } from '../common/base.entity';
import { User } from './user.entity';
export declare class UsageTracking extends BaseEntity {
    userId: string;
    user: User;
    periodYear: number;
    periodMonth: number;
    transactionsCount: number;
    accountsCount: number;
    budgetsCount: number;
    groupsCount: number;
    investmentsCount: number;
    reportsCount: number;
    apiCallsCount: number;
    exportsCount: number;
    importsCount: number;
    storageUsedBytes: number;
    aiAssistantCalls: number;
    advancedAnalyticsViews: number;
    insightsGenerated: number;
    lastUpdatedPerResource: Record<string, string> | null;
}
