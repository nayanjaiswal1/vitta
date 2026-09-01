import { Cache } from 'cache-manager';
export declare class CacheService {
    private cacheManager;
    private readonly logger;
    constructor(cacheManager: Cache);
    get<T>(key: string): Promise<T | null>;
    getWithStatus<T>(key: string): Promise<{
        data: T | null;
        fromCache: boolean;
    }>;
    set<T>(key: string, value: T, ttl?: number): Promise<void>;
    del(key: string): Promise<void>;
    delMany(keys: string[]): Promise<void>;
    reset(): Promise<void>;
    getOrSet<T>(key: string, fn: () => Promise<T>, ttl?: number): Promise<T>;
    invalidateUserCache(userId: string, patterns: string[]): Promise<void>;
    warmCache<T>(key: string, fn: () => Promise<T>, ttl?: number): Promise<void>;
    getStats(): Promise<Record<string, unknown>>;
    buildUserKey(userId: string, key: string): string;
    buildEntityKey(entity: string, id: string, key?: string): string;
    cacheDashboard(userId: string, data: Record<string, unknown>): Promise<void>;
    getCachedDashboard(userId: string): Promise<Record<string, unknown> | null>;
    cacheAnalytics(userId: string, period: string, data: Record<string, unknown>): Promise<void>;
    getCachedAnalytics(userId: string, period: string): Promise<Record<string, unknown> | null>;
    cacheBudgetSummary(userId: string, data: Record<string, unknown>): Promise<void>;
    getCachedBudgetSummary(userId: string): Promise<Record<string, unknown> | null>;
    cacheAccountBalances(userId: string, data: Record<string, unknown>): Promise<void>;
    getCachedAccountBalances(userId: string): Promise<Record<string, unknown> | null>;
    cacheCategoryStats(userId: string, data: Record<string, unknown>): Promise<void>;
    getCachedCategoryStats(userId: string): Promise<Record<string, unknown> | null>;
    invalidateAllUserCaches(userId: string): Promise<void>;
}
