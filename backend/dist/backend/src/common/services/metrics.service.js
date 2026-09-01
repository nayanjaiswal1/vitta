"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var MetricsService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsService = void 0;
const common_1 = require("@nestjs/common");
let MetricsService = MetricsService_1 = class MetricsService {
    constructor() {
        this.logger = new common_1.Logger(MetricsService_1.name);
        this.metrics = new Map();
        this.maxMetricsPerName = 1000;
    }
    incrementCounter(name, value = 1, tags) {
        const metric = {
            name,
            value,
            timestamp: new Date(),
            tags,
        };
        this.addMetric(name, metric);
        this.logMetric('COUNTER', metric);
    }
    recordGauge(name, value, tags) {
        const metric = {
            name,
            value,
            timestamp: new Date(),
            tags,
        };
        this.addMetric(name, metric);
        this.logMetric('GAUGE', metric);
    }
    recordDuration(name, durationMs, tags) {
        const metric = {
            name,
            value: durationMs,
            timestamp: new Date(),
            tags,
        };
        this.addMetric(name, metric);
        this.logMetric('DURATION', metric);
    }
    recordError(name, error, tags) {
        const metric = {
            name,
            value: 1,
            timestamp: new Date(),
            tags: {
                ...tags,
                error: error.message,
                stack: error.stack?.substring(0, 200),
            },
        };
        this.addMetric(name, metric);
        this.logger.error(`[METRIC ERROR] ${name}: ${error.message}`, error.stack);
    }
    getMetrics(name, limit) {
        const metrics = this.metrics.get(name) || [];
        return limit ? metrics.slice(-limit) : metrics;
    }
    getMetricNames() {
        return Array.from(this.metrics.keys());
    }
    getStats(name, windowMs) {
        const metrics = this.getMetrics(name);
        if (metrics.length === 0)
            return null;
        const now = Date.now();
        const filtered = windowMs
            ? metrics.filter((m) => now - m.timestamp.getTime() < windowMs)
            : metrics;
        if (filtered.length === 0)
            return null;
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
    clearOldMetrics(olderThanMs = 3600000) {
        const cutoff = Date.now() - olderThanMs;
        for (const [name, metrics] of this.metrics.entries()) {
            const filtered = metrics.filter((m) => m.timestamp.getTime() > cutoff);
            this.metrics.set(name, filtered);
        }
        this.logger.debug(`Cleared metrics older than ${olderThanMs}ms`);
    }
    getHealthSummary() {
        const totalMetrics = Array.from(this.metrics.values()).reduce((sum, arr) => sum + arr.length, 0);
        const recentErrors = this.getMetrics('email_sync_error', 100).length;
        return {
            totalMetrics,
            metricNames: this.metrics.size,
            recentErrors,
            memoryUsage: process.memoryUsage().heapUsed,
        };
    }
    addMetric(name, metric) {
        if (!this.metrics.has(name)) {
            this.metrics.set(name, []);
        }
        const metrics = this.metrics.get(name);
        metrics.push(metric);
        if (metrics.length > this.maxMetricsPerName) {
            metrics.shift();
        }
    }
    logMetric(type, metric) {
        if (process.env.METRICS_ENABLED === 'true' && process.env.LOG_LEVEL === 'debug') {
            const tags = metric.tags ? JSON.stringify(metric.tags) : '';
            this.logger.debug(`[${type}] ${metric.name}=${metric.value} ${tags}`);
        }
    }
    percentile(sortedValues, percentile) {
        const index = Math.ceil((percentile / 100) * sortedValues.length) - 1;
        return sortedValues[Math.max(0, index)];
    }
};
exports.MetricsService = MetricsService;
exports.MetricsService = MetricsService = MetricsService_1 = __decorate([
    (0, common_1.Injectable)()
], MetricsService);
//# sourceMappingURL=metrics.service.js.map