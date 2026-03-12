import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { SubscriptionsService } from '../../modules/subscriptions/subscriptions.service';
import { TierLimits } from '../config/subscription-config';

/**
 * Interceptor to track resource usage
 * Can be applied to routes that create resources (transactions, accounts, etc.)
 */
@Injectable()
export class UsageTrackingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(UsageTrackingInterceptor.name);

  constructor(
    private reflector: Reflector,
    private subscriptionsService: SubscriptionsService,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const resource = this.reflector.get<string>('trackUsage', context.getHandler());

    if (!resource) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id || request.user?.userId;

    if (!userId) {
      return next.handle();
    }

    // Check if user has reached limit BEFORE creating the resource
    const hasReachedLimit = await this.subscriptionsService.checkUsageLimit(
      userId,
      resource as keyof TierLimits,
    );

    if (hasReachedLimit) {
      throw new BadRequestException(
        `You have reached your ${resource} limit for this billing period. Please upgrade your subscription to continue.`,
      );
    }

    // After successful creation, increment usage
    return next.handle().pipe(
      tap(async () => {
        try {
          const resourceName = resource.replace('max', '').toLowerCase();
          await this.subscriptionsService.incrementUsage(userId, resourceName);
        } catch (error) {
          this.logger.error(`Failed to track usage: ${error.message}`, error.stack);
          // Don't fail the request if usage tracking fails
        }
      }),
    );
  }
}
