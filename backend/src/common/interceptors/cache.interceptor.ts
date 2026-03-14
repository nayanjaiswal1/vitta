import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Inject,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of } from 'rxjs';
import { Request } from 'express';
import { tap } from 'rxjs/operators';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import {
  CACHE_KEY_METADATA,
  CACHE_TTL_METADATA,
  CACHE_USER_SPECIFIC,
  INVALIDATE_CACHE_METADATA,
} from '../decorators/cache.decorator';

/**
 * Cache interceptor for automatic response caching
 * Works with @Cache decorator
 */
@Injectable()
export class CacheInterceptor implements NestInterceptor {
  private readonly logger = new Logger(CacheInterceptor.name);

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const handler = context.getHandler();

    // Check for cache configuration
    const cacheKeyTemplate = this.reflector.get<string>(CACHE_KEY_METADATA, handler);
    const cacheTTL = this.reflector.get<number>(CACHE_TTL_METADATA, handler);
    const userSpecific = this.reflector.get<boolean>(CACHE_USER_SPECIFIC, handler);

    // Check for cache invalidation
    const invalidateKeys = this.reflector.get<string[]>(INVALIDATE_CACHE_METADATA, handler);

    // If no cache config, just continue
    if (!cacheKeyTemplate || request.method !== 'GET') {
      // Handle cache invalidation for mutations
      if (invalidateKeys && request.method !== 'GET') {
        return next.handle().pipe(
          tap(async () => {
            await this.invalidateCacheKeys(invalidateKeys, request);
          }),
        );
      }
      return next.handle();
    }

    // Build cache key
    const cacheKey = this.buildCacheKey(cacheKeyTemplate, request, userSpecific);

    // Try to get from cache
    try {
      const cachedResponse = await this.cacheManager.get(cacheKey);
      if (cachedResponse) {
        this.logger.debug(`Cache hit: ${cacheKey}`);
        return of(cachedResponse);
      }
    } catch (error) {
      this.logger.error(`Cache get error: ${error.message}`, error.stack);
    }

    // Cache miss - execute handler and cache result
    this.logger.debug(`Cache miss: ${cacheKey}`);
    return next.handle().pipe(
      tap(async (response) => {
        try {
          // Only cache successful responses
          if (response && response.success !== false) {
            await this.cacheManager.set(cacheKey, response, cacheTTL * 1000);
            this.logger.debug(`Cached: ${cacheKey} (TTL: ${cacheTTL}s)`);
          }
        } catch (error) {
          this.logger.error(`Cache set error: ${error.message}`, error.stack);
        }
      }),
    );
  }

  /**
   * Build cache key from template
   */
  private buildCacheKey(template: string, request: Request, userSpecific: boolean): string {
    let key = template;

    // Replace userId
    if (userSpecific && (request.user as Record<string, unknown>)?.userId) {
      key = key.replace('{userId}', (request.user as Record<string, unknown>).userId as string);
    }

    // Replace id from params
    if (request.params?.id) {
      key = key.replace('{id}', request.params.id);
    }

    // Replace query params
    const queryString = JSON.stringify(request.query || {});
    key = key.replace('{query}', queryString);

    // Replace body params (for POST requests)
    const bodyString = JSON.stringify(request.body || {});
    key = key.replace('{body}', bodyString);

    return key;
  }

  /**
   * Invalidate cache keys
   */
  private async invalidateCacheKeys(keys: string[], request: Request): Promise<void> {
    try {
      for (const keyTemplate of keys) {
        const key = this.buildCacheKey(keyTemplate, request, true);

        // If key has wildcards, we need to delete all matching keys
        if (key.includes('*')) {
          // Note: This requires Redis SCAN or similar for pattern matching
          // For now, we'll delete the specific key
          this.logger.debug(`Cache invalidation (pattern): ${key}`);
          // await this.deletePattern(key);
        } else {
          await this.cacheManager.del(key);
          this.logger.debug(`Cache invalidated: ${key}`);
        }
      }
    } catch (error) {
      this.logger.error(`Cache invalidation error: ${error.message}`, error.stack);
    }
  }

  /**
   * Delete cache keys by pattern (Redis specific)
   * This would need to be implemented with Redis commands
   */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  private async deletePattern(_pattern: string): Promise<void> {
    // Implementation would depend on cache-manager-redis-store
    // For now, just log
    this.logger.debug(`Would delete pattern: ${_pattern}`);
  }
}
