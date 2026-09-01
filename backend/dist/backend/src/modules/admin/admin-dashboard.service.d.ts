import { Repository } from 'typeorm';
import { User, Transaction, AuditLog, Budget } from '@database/entities';
export declare class AdminDashboardService {
    private userRepository;
    private transactionRepository;
    private auditLogRepository;
    private budgetRepository;
    constructor(userRepository: Repository<User>, transactionRepository: Repository<Transaction>, auditLogRepository: Repository<AuditLog>, budgetRepository: Repository<Budget>);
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
}
