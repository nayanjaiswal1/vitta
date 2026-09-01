import { HealthService } from './health.service';
export declare class HealthController {
    private readonly healthService;
    constructor(healthService: HealthService);
    check(): {
        status: string;
        timestamp: string;
        uptime: number;
        environment: string;
    };
    getDetailedHealth(): Promise<import("./health.service").HealthStatus>;
    getDatabaseHealth(): Promise<import("./health.service").HealthCheck>;
    getRedisHealth(): Promise<import("./health.service").HealthCheck>;
    getReadiness(): Promise<{
        status: string;
    }>;
    getLiveness(): {
        status: string;
    };
}
