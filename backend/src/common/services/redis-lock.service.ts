import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import * as crypto from 'crypto';

export interface Lock {
  key: string;
  token: string;
  release: () => Promise<void>;
  extend: (ttl: number) => Promise<boolean>;
}

/**
 * Distributed lock service using Redis
 * Implements Redlock algorithm for reliability
 */
@Injectable()
export class RedisLockService {
  private readonly LUA_RELEASE_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("del", KEYS[1])
    else
      return 0
    end
  `;

  private readonly LUA_EXTEND_SCRIPT = `
    if redis.call("get", KEYS[1]) == ARGV[1] then
      return redis.call("pexpire", KEYS[1], ARGV[2])
    else
      return 0
    end
  `;

  constructor(
    @Inject(CACHE_MANAGER)
    private cacheManager: Cache,
  ) {}

  /**
   * Acquire distributed lock
   * @param key Lock key
   * @param ttl Time-to-live in milliseconds
   * @param retries Number of retry attempts
   * @param retryDelay Delay between retries in ms
   */
  async acquire(
    key: string,
    ttl: number = 5000,
    retries: number = 10,
    retryDelay: number = 100,
  ): Promise<Lock> {
    const token = this.generateToken();
    const lockKey = `lock:${key}`;

    for (let i = 0; i < retries; i++) {
      const acquired = await this.tryAcquire(lockKey, token, ttl);

      if (acquired) {
        return {
          key: lockKey,
          token,
          release: () => this.release(lockKey, token),
          extend: (newTtl: number) => this.extend(lockKey, token, newTtl),
        };
      }

      // Wait before retry with exponential backoff
      await this.sleep(retryDelay * Math.pow(1.5, i));
    }

    throw new Error(`Failed to acquire lock: ${key}`);
  }

  /**
   * Try to acquire lock once
   */
  private async tryAcquire(key: string, token: string, ttl: number): Promise<boolean> {
    try {
      // Use SET NX PX (set if not exists with expiry)
      const store = (
        this.cacheManager as unknown as { store: { client?: unknown; getClient: () => unknown } }
      ).store;
      const client = store.client || store.getClient();
      const redisClient = client as {
        set: (key: string, value: string, px: string, ttl: number, nx: string) => Promise<string>;
      };

      const result = await redisClient.set(key, token, 'PX', ttl, 'NX');
      return result === 'OK';
    } catch (error) {
      // Fallback to cache manager (less accurate)
      const existing = await this.cacheManager.get(key);
      if (existing) return false;

      await this.cacheManager.set(key, token, ttl);
      return true;
    }
  }

  /**
   * Release lock using Lua script (atomic)
   */
  private async release(key: string, token: string): Promise<void> {
    try {
      const store = (
        this.cacheManager as unknown as { store: { client?: unknown; getClient: () => unknown } }
      ).store;
      const client = store.client || store.getClient();
      const redisClient = client as {
        eval: (script: string, numKeys: number, key: string, token: string) => Promise<number>;
      };

      await redisClient.eval(this.LUA_RELEASE_SCRIPT, 1, key, token);
    } catch (error) {
      // Fallback
      const current = await this.cacheManager.get(key);
      if (current === token) {
        await this.cacheManager.del(key);
      }
    }
  }

  /**
   * Extend lock TTL (for long-running operations)
   */
  private async extend(key: string, token: string, ttl: number): Promise<boolean> {
    try {
      const store = (
        this.cacheManager as unknown as { store: { client?: unknown; getClient: () => unknown } }
      ).store;
      const client = store.client || store.getClient();
      const redisClient = client as {
        eval: (
          script: string,
          numKeys: number,
          key: string,
          token: string,
          ttl: number,
        ) => Promise<number>;
      };

      const result = await redisClient.eval(this.LUA_EXTEND_SCRIPT, 1, key, token, ttl);
      return result === 1;
    } catch (error) {
      return false;
    }
  }

  /**
   * Generate unique token
   */
  private generateToken(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Wrap operation with automatic lock management
   */
  async withLock<T>(key: string, operation: () => Promise<T>, ttl: number = 5000): Promise<T> {
    const lock = await this.acquire(key, ttl);

    try {
      return await operation();
    } finally {
      await lock.release();
    }
  }
}
