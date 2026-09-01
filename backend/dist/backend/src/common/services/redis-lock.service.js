"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RedisLockService = void 0;
const common_1 = require("@nestjs/common");
const cache_manager_1 = require("@nestjs/cache-manager");
const crypto = __importStar(require("crypto"));
let RedisLockService = class RedisLockService {
    constructor(cacheManager) {
        this.cacheManager = cacheManager;
        this.LUA_RELEASE_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;
        this.LUA_EXTEND_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("pexpire", KEYS[1], ARGV[2])
    else
      return 0
    end
  `;
    }
    async acquire(key, ttl = 5000, retries = 10, retryDelay = 100) {
        const token = this.generateToken();
        const lockKey = `lock:${key}`;
        for (let i = 0; i < retries; i++) {
            const acquired = await this.tryAcquire(lockKey, token, ttl);
            if (acquired) {
                return {
                    key: lockKey,
                    token,
                    release: () => this.release(lockKey, token),
                    extend: (newTtl) => this.extend(lockKey, token, newTtl),
                };
            }
            await this.sleep(retryDelay * Math.pow(1.5, i));
        }
        throw new Error(`Failed to acquire lock: ${key}`);
    }
    async tryAcquire(key, token, ttl) {
        try {
            const store = this.cacheManager.store;
            const client = store.client || store.getClient();
            const redisClient = client;
            const result = await redisClient.set(key, token, 'PX', ttl, 'NX');
            return result === 'OK';
        }
        catch (error) {
            const existing = await this.cacheManager.get(key);
            if (existing)
                return false;
            await this.cacheManager.set(key, token, ttl);
            return true;
        }
    }
    async release(key, token) {
        try {
            const store = this.cacheManager.store;
            const client = store.client || store.getClient();
            const redisClient = client;
            await redisClient.eval(this.LUA_RELEASE_SCRIPT, 1, key, token);
        }
        catch (error) {
            const current = await this.cacheManager.get(key);
            if (current === token) {
                await this.cacheManager.del(key);
            }
        }
    }
    async extend(key, token, ttl) {
        try {
            const store = this.cacheManager.store;
            const client = store.client || store.getClient();
            const redisClient = client;
            const result = await redisClient.eval(this.LUA_EXTEND_SCRIPT, 1, key, token, ttl);
            return result === 1;
        }
        catch (error) {
            return false;
        }
    }
    generateToken() {
        return crypto.randomBytes(16).toString('hex');
    }
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    async withLock(key, operation, ttl = 5000) {
        const lock = await this.acquire(key, ttl);
        try {
            return await operation();
        }
        finally {
            await lock.release();
        }
    }
};
exports.RedisLockService = RedisLockService;
exports.RedisLockService = RedisLockService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, common_1.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [Object])
], RedisLockService);
//# sourceMappingURL=redis-lock.service.js.map