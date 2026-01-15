import { Injectable, Logger } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { CacheService } from '@common/services/cache.service';

export interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  checks: {
    database: HealthCheck;
    redis: HealthCheck;
  };
  info: {
    uptime: number;
    environment: string;
    nodeVersion: string;
    memoryUsage: {
      heapUsed: string;
      heapTotal: string;
      external: string;
      rss: string;
    };
  };
}

export interface HealthCheck {
  status: 'up' | 'down';
  responseTime?: number;
  error?: string;
  details?: Record<string, unknown>;
}

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Comprehensive health check of all critical services
   */
  async checkHealth(): Promise<HealthStatus> {
    const [databaseCheck, redisCheck] = await Promise.allSettled([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const database: HealthCheck =
      databaseCheck.status === 'fulfilled'
        ? databaseCheck.value
        : { status: 'down', error: 'Check failed' };

    const redis: HealthCheck =
      redisCheck.status === 'fulfilled'
        ? redisCheck.value
        : { status: 'down', error: 'Check failed' };

    // Determine overall status
    let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    if (database.status === 'down') {
      status = 'unhealthy'; // Database is critical
    } else if (redis.status === 'down') {
      status = 'degraded'; // Redis is important but not critical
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

  /**
   * Check database connectivity and performance
   */
  async checkDatabase(): Promise<HealthCheck> {
    const startTime = Date.now();

    try {
      // Simple query to check database connectivity
      await this.dataSource.query('SELECT 1');

      const responseTime = Date.now() - startTime;

      // Get connection pool stats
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
    } catch (error) {
      this.logger.error(
        'Database health check failed',
        error instanceof Error ? error.stack : error,
      );
      return {
        status: 'down',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Check Redis connectivity and performance
   */
  async checkRedis(): Promise<HealthCheck> {
    const startTime = Date.now();

    try {
      // Test Redis by setting and getting a value
      const testKey = 'health:check:test';
      const testValue = Date.now().toString();

      await this.cacheService.set(testKey, testValue, 10);
      const retrieved = await this.cacheService.get<string>(testKey);

      const responseTime = Date.now() - startTime;

      if (retrieved !== testValue) {
        throw new Error('Redis read/write verification failed');
      }

      // Clean up test key
      await this.cacheService.del(testKey);

      return {
        status: 'up',
        responseTime,
        details: {
          readWrite: 'ok',
        },
      };
    } catch (error) {
      this.logger.error('Redis health check failed', error instanceof Error ? error.stack : error);
      return {
        status: 'down',
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
