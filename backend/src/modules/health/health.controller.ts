import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Public } from '@common/decorators/public.decorator';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  /**
   * Basic health check endpoint
   * Returns 200 OK if application is running
   */
  @Get()
  @Public()
  check() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };
  }

  /**
   * Detailed health check with all dependencies
   * Checks database, Redis, and other critical services
   */
  @Get('detailed')
  @Public()
  async getDetailedHealth() {
    return this.healthService.checkHealth();
  }

  /**
   * Database health check
   */
  @Get('database')
  @Public()
  async getDatabaseHealth() {
    return this.healthService.checkDatabase();
  }

  /**
   * Redis health check
   */
  @Get('redis')
  @Public()
  async getRedisHealth() {
    return this.healthService.checkRedis();
  }

  /**
   * Readiness probe for Kubernetes/Docker
   * Checks if application is ready to receive traffic
   */
  @Get('ready')
  @Public()
  async getReadiness() {
    const health = await this.healthService.checkHealth();
    if (health.status !== 'healthy') {
      throw new Error('Application not ready');
    }
    return { status: 'ready' };
  }

  /**
   * Liveness probe for Kubernetes/Docker
   * Checks if application is alive
   */
  @Get('live')
  @Public()
  getLiveness() {
    return { status: 'alive' };
  }
}
