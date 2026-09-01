import { DataSource } from 'typeorm';
import { CacheService } from '@common/services/cache.service';
export interface HealthStatus {
    status: 'healthy' | 'degraded' | 'unhealthy';
    timestamp: string;
    checks: {
        database: HealthCheck;
        redis: HealthCheck;
    };
    info: {
        uptime: number;
        environment: string;
        nodeVersion: string;
        memoryUsage: {
            heapUsed: string;
            heapTotal: string;
            external: string;
            rss: string;
        };
    };
}
export interface HealthCheck {
    status: 'up' | 'down';
    responseTime?: number;
    error?: string;
    details?: Record<string, unknown>;
}
export declare class HealthService {
    private readonly dataSource;
    private readonly cacheService;
    private readonly logger;
    constructor(dataSource: DataSource, cacheService: CacheService);
    checkHealth(): Promise<HealthStatus>;
    checkDatabase(): Promise<HealthCheck>;
    checkRedis(): Promise<HealthCheck>;
}
