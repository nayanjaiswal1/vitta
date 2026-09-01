interface Metric {
    name: string;
    value: number;
    timestamp: Date;
    tags?: Record<string, string>;
}
export declare class MetricsService {
    private readonly logger;
    private metrics;
    private readonly maxMetricsPerName;
    incrementCounter(name: string, value?: number, tags?: Record<string, string>): void;
    recordGauge(name: string, value: number, tags?: Record<string, string>): void;
    recordDuration(name: string, durationMs: number, tags?: Record<string, string>): void;
    recordError(name: string, error: Error, tags?: Record<string, string>): void;
    getMetrics(name: string, limit?: number): Metric[];
    getMetricNames(): string[];
    getStats(name: string, windowMs?: number): {
        count: number;
        sum: number;
        avg: number;
        min: number;
        max: number;
        p50: number;
        p95: number;
        p99: number;
    } | null;
    clearOldMetrics(olderThanMs?: number): void;
    getHealthSummary(): {
        totalMetrics: number;
        metricNames: number;
        recentErrors: number;
        memoryUsage: number;
    };
    private addMetric;
    private logMetric;
    private percentile;
}
export {};
