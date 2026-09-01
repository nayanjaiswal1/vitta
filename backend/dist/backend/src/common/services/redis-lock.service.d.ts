import { Cache } from 'cache-manager';
export interface Lock {
    key: string;
    token: string;
    release: () => Promise<void>;
    extend: (ttl: number) => Promise<boolean>;
}
export declare class RedisLockService {
    private cacheManager;
    private readonly LUA_RELEASE_SCRIPT;
    private readonly LUA_EXTEND_SCRIPT;
    constructor(cacheManager: Cache);
    acquire(key: string, ttl?: number, retries?: number, retryDelay?: number): Promise<Lock>;
    private tryAcquire;
    private release;
    private extend;
    private generateToken;
    private sleep;
    withLock<T>(key: string, operation: () => Promise<T>, ttl?: number): Promise<T>;
}
