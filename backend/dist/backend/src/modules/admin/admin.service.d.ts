import { Repository } from 'typeorm';
import { User, Transaction, Budget, Account, Subscription } from '@database/entities';
import { UpdateUserRoleDto, UpdateSubscriptionDto, SuspendUserDto } from './dto/admin.dto';
export declare class AdminService {
    private userRepository;
    private transactionRepository;
    private budgetRepository;
    private accountRepository;
    private subscriptionRepository;
    constructor(userRepository: Repository<User>, transactionRepository: Repository<Transaction>, budgetRepository: Repository<Budget>, accountRepository: Repository<Account>, subscriptionRepository: Repository<Subscription>);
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
    private getAverageQueryTime;
    private getDatabaseSize;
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
    private sanitizeUser;
}
