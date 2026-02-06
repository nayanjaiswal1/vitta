import { Injectable, Logger } from '@nestjs/common';

interface Metric {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
}

@Injectable()
export class MetricsService {
  private readonly logger = new Logger(MetricsService.name);
  private metrics: Map<string, Metric[]> = new Map();
  private readonly maxMetricsPerName = 1000; // Keep last 1000 metrics per name

  /**
   * Record a counter metric (increments)
   */
  incrementCounter(name: string, value: number = 1, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value,
      timestamp: new Date(),
      tags,
    };

    this.addMetric(name, metric);
    this.logMetric('COUNTER', metric);
  }

  /**
   * Record a gauge metric (current value)
   */
  recordGauge(name: string, value: number, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value,
      timestamp: new Date(),
      tags,
    };

    this.addMetric(name, metric);
    this.logMetric('GAUGE', metric);
  }

  /**
   * Record a duration metric (in milliseconds)
   */
  recordDuration(name: string, durationMs: number, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value: durationMs,
      timestamp: new Date(),
      tags,
    };

    this.addMetric(name, metric);
    this.logMetric('DURATION', metric);
  }

  /**
   * Record an error
   */
  recordError(name: string, error: Error, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value: 1,
      timestamp: new Date(),
      tags: {
        ...tags,
        error: error.message,
        stack: error.stack?.substring(0, 200), // Truncate stack
      },
    };

    this.addMetric(name, metric);
    this.logger.error(`[METRIC ERROR] ${name}: ${error.message}`, error.stack);
  }

  /**
   * Get metrics for a specific name
   */
  getMetrics(name: string, limit?: number): Metric[] {
    const metrics = this.metrics.get(name) || [];
    return limit ? metrics.slice(-limit) : metrics;
  }

  /**
   * Get all metric names
   */
  getMetricNames(): string[] {
    return Array.from(this.metrics.keys());
  }

  /**
   * Get aggregated statistics for a metric
   */
  getStats(
    name: string,
    windowMs?: number,
  ): {
    count: number;
    sum: number;
    avg: number;
    min: number;
    max: number;
    p50: number;
    p95: number;
    p99: number;
  } | null {
    const metrics = this.getMetrics(name);
    if (metrics.length === 0) return null;

    // Filter by time window if specified
    const now = Date.now();
    const filtered = windowMs
      ? metrics.filter((m) => now - m.timestamp.getTime() < windowMs)
      : metrics;

    if (filtered.length === 0) return null;

    const values = filtered.map((m) => m.value).sort((a, b) => a - b);
    const sum = values.reduce((acc, val) => acc + val, 0);

    return {
      count: values.length,
      sum,
      avg: sum / values.length,
      min: values[0],
      max: values[values.length - 1],
      p50: this.percentile(values, 50),
      p95: this.percentile(values, 95),
      p99: this.percentile(values, 99),
    };
  }

  /**
   * Clear old metrics
   */
  clearOldMetrics(olderThanMs: number = 3600000): void {
    const cutoff = Date.now() - olderThanMs;

    for (const [name, metrics] of this.metrics.entries()) {
      const filtered = metrics.filter((m) => m.timestamp.getTime() > cutoff);
      this.metrics.set(name, filtered);
    }

    this.logger.debug(`Cleared metrics older than ${olderThanMs}ms`);
  }

  /**
   * Get health metrics summary
   */
  getHealthSummary(): {
    totalMetrics: number;
    metricNames: number;
    recentErrors: number;
    memoryUsage: number;
  } {
    const totalMetrics = Array.from(this.metrics.values()).reduce(
      (sum, arr) => sum + arr.length,
      0,
    );

    const recentErrors = this.getMetrics('email_sync_error', 100).length;

    return {
      totalMetrics,
      metricNames: this.metrics.size,
      recentErrors,
      memoryUsage: process.memoryUsage().heapUsed,
    };
  }

  /**
   * Internal: Add metric to storage
   */
  private addMetric(name: string, metric: Metric): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metrics = this.metrics.get(name)!;
    metrics.push(metric);

    // Keep only last N metrics
    if (metrics.length > this.maxMetricsPerName) {
      metrics.shift();
    }
  }

  /**
   * Internal: Log metric (can be disabled in production)
   */
  private logMetric(type: string, metric: Metric): void {
    if (process.env.METRICS_ENABLED === 'true' && process.env.LOG_LEVEL === 'debug') {
      const tags = metric.tags ? JSON.stringify(metric.tags) : '';
      this.logger.debug(`[${type}] ${metric.name}=${metric.value} ${tags}`);
    }
  }

  /**
   * Internal: Calculate percentile
   */
  private percentile(sortedValues: number[], percentile: number): number {
    const index = Math.ceil((percentile / 100) * sortedValues.length) - 1;
    return sortedValues[Math.max(0, index)];
  }
}
