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
var CacheService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheService = void 0;
const common_1 = require("@nestjs/common");
const cache_manager_1 = require("@nestjs/cache-manager");
let CacheService = CacheService_1 = class CacheService {
    constructor(cacheManager) {
        this.cacheManager = cacheManager;
        this.logger = new common_1.Logger(CacheService_1.name);
    }
    async get(key) {
        try {
            const result = await this.cacheManager.get(key);
            return result !== undefined ? result : null;
        }
        catch (error) {
            this.logger.warn(`Cache unavailable for key ${key}, falling back to source`);
            return null;
        }
    }
    async getWithStatus(key) {
        try {
            const result = await this.cacheManager.get(key);
            return {
                data: result !== undefined ? result : null,
                fromCache: result !== undefined,
            };
        }
        catch (error) {
            this.logger.warn(`Cache unavailable for key ${key}, falling back to source`);
            return { data: null, fromCache: false };
        }
    }
    async set(key, value, ttl) {
        try {
            if (ttl) {
                await this.cacheManager.set(key, value, ttl * 1000);
            }
            else {
                await this.cacheManager.set(key, value);
            }
        }
        catch (error) {
            this.logger.error(`Cache set error for key ${key}`, error instanceof Error ? error.stack : error);
        }
    }
    async del(key) {
        try {
            await this.cacheManager.del(key);
        }
        catch (error) {
            this.logger.error(`Cache delete error for key ${key}`, error instanceof Error ? error.stack : error);
        }
    }
    async delMany(keys) {
        try {
            await Promise.all(keys.map((key) => this.cacheManager.del(key)));
        }
        catch (error) {
            this.logger.error('Cache delete many error', error instanceof Error ? error.stack : error);
        }
    }
    async reset() {
        try {
            await this.cacheManager.reset();
        }
        catch (error) {
            this.logger.error('Cache reset error', error instanceof Error ? error.stack : error);
        }
    }
    async getOrSet(key, fn, ttl) {
        const cached = await this.get(key);
        if (cached !== null && cached !== undefined) {
            return cached;
        }
        const result = await fn();
        await this.set(key, result, ttl);
        return result;
    }
    async invalidateUserCache(userId, patterns) {
        const keys = patterns.map((pattern) => pattern.replace('{userId}', userId));
        await this.delMany(keys);
    }
    async warmCache(key, fn, ttl) {
        try {
            const data = await fn();
            await this.set(key, data, ttl);
            this.logger.log(`Cache warmed: ${key}`);
        }
        catch (error) {
            this.logger.error(`Cache warming error for key ${key}`, error instanceof Error ? error.stack : error);
        }
    }
    async getStats() {
        return {};
    }
    buildUserKey(userId, key) {
        return `user:${userId}:${key}`;
    }
    buildEntityKey(entity, id, key) {
        if (key) {
            return `${entity}:${id}:${key}`;
        }
        return `${entity}:${id}`;
    }
    async cacheDashboard(userId, data) {
        const key = this.buildUserKey(userId, 'dashboard');
        await this.set(key, data, 300);
    }
    async getCachedDashboard(userId) {
        const key = this.buildUserKey(userId, 'dashboard');
        return this.get(key);
    }
    async cacheAnalytics(userId, period, data) {
        const key = this.buildUserKey(userId, `analytics:${period}`);
        await this.set(key, data, 900);
    }
    async getCachedAnalytics(userId, period) {
        const key = this.buildUserKey(userId, `analytics:${period}`);
        return this.get(key);
    }
    async cacheBudgetSummary(userId, data) {
        const key = this.buildUserKey(userId, 'budget-summary');
        await this.set(key, data, 600);
    }
    async getCachedBudgetSummary(userId) {
        const key = this.buildUserKey(userId, 'budget-summary');
        return this.get(key);
    }
    async cacheAccountBalances(userId, data) {
        const key = this.buildUserKey(userId, 'account-balances');
        await this.set(key, data, 300);
    }
    async getCachedAccountBalances(userId) {
        const key = this.buildUserKey(userId, 'account-balances');
        return this.get(key);
    }
    async cacheCategoryStats(userId, data) {
        const key = this.buildUserKey(userId, 'category-stats');
        await this.set(key, data, 1800);
    }
    async getCachedCategoryStats(userId) {
        const key = this.buildUserKey(userId, 'category-stats');
        return this.get(key);
    }
    async invalidateAllUserCaches(userId) {
        const patterns = [
            'dashboard',
            'analytics:*',
            'budget-summary',
            'account-balances',
            'category-stats',
        ];
        await Promise.all(patterns.map((pattern) => {
            const key = this.buildUserKey(userId, pattern);
            return this.del(key);
        }));
    }
};
exports.CacheService = CacheService;
exports.CacheService = CacheService = CacheService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [Object])
], CacheService);
//# sourceMappingURL=cache.service.js.map