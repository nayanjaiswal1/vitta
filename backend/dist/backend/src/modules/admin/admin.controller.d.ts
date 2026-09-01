import { AdminService } from './admin.service';
import { AdminDashboardService } from './admin-dashboard.service';
import { UpdateUserRoleDto, UpdateSubscriptionDto, SuspendUserDto } from './dto/admin.dto';
export declare class AdminController {
    private readonly adminService;
    private readonly dashboardService;
    constructor(adminService: AdminService, dashboardService: AdminDashboardService);
    getAllUsers(page?: number, limit?: number): Promise<{
        users: Record<string, unknown>[];
        total: number;
        page: number;
        pages: number;
    }>;
    getUserDetails(userId: string): Promise<{
        stats: {
            transactions: number;
            accounts: number;
            budgets: number;
        };
    }>;
    updateUserRole(adminId: string, userId: string, updateDto: UpdateUserRoleDto): Promise<Record<string, unknown>>;
    updateSubscription(userId: string, updateDto: UpdateSubscriptionDto): Promise<Record<string, unknown>>;
    suspendUser(adminId: string, userId: string, suspendDto: SuspendUserDto): Promise<{
        message: string;
        user: Record<string, unknown>;
    }>;
    getSystemStats(days?: number): Promise<{
        period: {
            days: number;
            startDate: string;
            endDate: string;
        };
        users: {
            total: number;
            new: number;
            active: number;
            bySubscription: {
                tier: string;
                count: string;
            }[];
        };
        transactions: {
            total: number;
            recent: number;
        };
        accounts: {
            total: number;
        };
        budgets: {
            total: number;
        };
    }>;
    getActivityLogs(limit?: number): Promise<{
        activities: {
            id: string;
            action: string;
            description: string;
            amount: number;
            userId: string;
            timestamp: Date;
        }[];
    }>;
    getPerformanceMetrics(): Promise<{
        database: {
            size: string;
            avgQueryTime: number;
        };
        server: {
            uptime: number;
            memory: {
                used: number;
                total: number;
            };
        };
    }>;
    getDashboardData(): Promise<{
        system: {
            memory: {
                total: number;
                used: number;
                free: number;
                usagePercentage: number;
            };
            cpu: {
                loadAverage: number[];
                cores: number;
            };
            system: {
                platform: NodeJS.Platform;
                uptime: number;
                hostname: string;
            };
            timestamp: Date;
        };
        users: {
            totalUsers: number;
            activeUsers: number;
            newUsers: number;
            inactiveUsers: number;
            activePercentage: number;
            tierDistribution: {
                tier: string;
                count: string;
            }[];
            dailyActiveUsers: any[];
        };
        features: {
            transactions: {
                total: number;
                lastMonth: number;
                avgPerUser: number;
            };
            groups: {
                total: number;
                active: number;
                lastMonth: number;
            };
            budgets: {
                total: number;
                lastMonth: number;
            };
            featureUsage: any[];
        };
        database: {
            tables: {
                name: string;
                count: number;
            }[];
            totalRecords: number;
        };
        generatedAt: Date;
    }>;
    getSystemMetrics(): Promise<{
        memory: {
            total: number;
            used: number;
            free: number;
            usagePercentage: number;
        };
        cpu: {
            loadAverage: number[];
            cores: number;
        };
        system: {
            platform: NodeJS.Platform;
            uptime: number;
            hostname: string;
        };
        timestamp: Date;
    }>;
    getUserActivityMetrics(days?: number): Promise<{
        totalUsers: number;
        activeUsers: number;
        newUsers: number;
        inactiveUsers: number;
        activePercentage: number;
        tierDistribution: {
            tier: string;
            count: string;
        }[];
        dailyActiveUsers: any[];
    }>;
    getFeatureUsageAnalytics(): Promise<{
        transactions: {
            total: number;
            lastMonth: number;
            avgPerUser: number;
        };
        groups: {
            total: number;
            active: number;
            lastMonth: number;
        };
        budgets: {
            total: number;
            lastMonth: number;
        };
        featureUsage: any[];
    }>;
    getDatabaseMetrics(): Promise<{
        tables: {
            name: string;
            count: number;
        }[];
        totalRecords: number;
    }>;
    getUserActivityHeatmap(): Promise<{
        date: any;
        hour: number;
        count: number;
    }[]>;
    getErrorRateMetrics(): Promise<{
        last24Hours: number;
        hourlyActivity: any[];
    }>;
    getSystemSettings(): Promise<{
        enableNewUserRegistrations: boolean;
        allowFreeTrial: boolean;
        enableEmailNotifications: boolean;
        maintenanceMode: boolean;
        limits: {
            freeTrialDays: number;
            maxAccountsFree: number;
            maxTransactionsFree: number;
        };
    }>;
    updateSystemSettings(settings: Record<string, unknown>): Promise<{
        message: string;
        settings: Record<string, unknown>;
    }>;
}
