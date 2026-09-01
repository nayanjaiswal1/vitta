"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var HealthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.HealthService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const cache_service_1 = require("../../common/services/cache.service");
let HealthService = HealthService_1 = class HealthService {
    constructor(dataSource, cacheService) {
        this.dataSource = dataSource;
        this.cacheService = cacheService;
        this.logger = new common_1.Logger(HealthService_1.name);
    }
    async checkHealth() {
        const [databaseCheck, redisCheck] = await Promise.allSettled([
            this.checkDatabase(),
            this.checkRedis(),
        ]);
        const database = databaseCheck.status === 'fulfilled'
            ? databaseCheck.value
            : { status: 'down', error: 'Check failed' };
        const redis = redisCheck.status === 'fulfilled'
            ? redisCheck.value
            : { status: 'down', error: 'Check failed' };
        let status = 'healthy';
        if (database.status === 'down') {
            status = 'unhealthy';
        }
        else if (redis.status === 'down') {
            status = 'degraded';
        }
        const memUsage = process.memoryUsage();
        return {
            status,
            timestamp: new Date().toISOString(),
            checks: {
                database,
                redis,
            },
            info: {
                uptime: process.uptime(),
                environment: process.env.NODE_ENV || 'development',
                nodeVersion: process.version,
                memoryUsage: {
                    heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)}MB`,
                    heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`,
                    external: `${Math.round(memUsage.external / 1024 / 1024)}MB`,
                    rss: `${Math.round(memUsage.rss / 1024 / 1024)}MB`,
                },
            },
        };
    }
    async checkDatabase() {
        const startTime = Date.now();
        try {
            await this.dataSource.query('SELECT 1');
            const responseTime = Date.now() - startTime;
            const isConnected = this.dataSource.isInitialized;
            return {
                status: 'up',
                responseTime,
                details: {
                    connected: isConnected,
                    database: this.dataSource.options.database,
                    type: this.dataSource.options.type,
                },
            };
        }
        catch (error) {
            this.logger.error('Database health check failed', error instanceof Error ? error.stack : error);
            return {
                status: 'down',
                responseTime: Date.now() - startTime,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
    async checkRedis() {
        const startTime = Date.now();
        try {
            const testKey = 'health:check:test';
            const testValue = Date.now().toString();
            await this.cacheService.set(testKey, testValue, 10);
            const retrieved = await this.cacheService.get(testKey);
            const responseTime = Date.now() - startTime;
            if (retrieved !== testValue) {
                throw new Error('Redis read/write verification failed');
            }
            await this.cacheService.del(testKey);
            return {
                status: 'up',
                responseTime,
                details: {
                    readWrite: 'ok',
                },
            };
        }
        catch (error) {
            this.logger.error('Redis health check failed', error instanceof Error ? error.stack : error);
            return {
                status: 'down',
                responseTime: Date.now() - startTime,
                error: error instanceof Error ? error.message : 'Unknown error',
            };
        }
    }
};
exports.HealthService = HealthService;
exports.HealthService = HealthService = HealthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectDataSource)()),
    __metadata("design:paramtypes", [typeorm_2.DataSource,
        cache_service_1.CacheService])
], HealthService);
//# sourceMappingURL=health.service.js.map