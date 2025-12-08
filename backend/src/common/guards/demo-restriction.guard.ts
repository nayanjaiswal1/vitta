import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { BLOCK_DEMO_KEY } from '@common/decorators/block-demo.decorator';

@Injectable()
export class DemoRestrictionGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const blockDemo = this.reflector.getAllAndOverride<boolean>(BLOCK_DEMO_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!blockDemo) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (user?.isDemo) {
      throw new ForbiddenException(
        'This action is not available in demo mode. Please create a free account to access all features.',
      );
    }

    return true;
  }
}
