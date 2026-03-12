import {
  Injectable,
  CanActivate,
  ExecutionContext,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { OWNERSHIP_KEY, OwnershipMetadata } from '../decorators/ownership.decorator';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private dataSource: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const ownershipMetadata = this.reflector.get<OwnershipMetadata>(
      OWNERSHIP_KEY,
      context.getHandler(),
    );

    if (!ownershipMetadata) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const entityId = request.params[ownershipMetadata.idParam || 'id'];

    if (!user || !entityId) {
      return false;
    }

    const repository = this.dataSource.getRepository(ownershipMetadata.entity);
    const entity = await repository.findOne({
      where: { id: entityId } as Record<string, unknown>,
    });

    if (!entity) {
      throw new NotFoundException(`Entity not found`);
    }

    // Most entities have userId or user relation
    const entityAny = entity as Record<string, unknown>;
    const ownerId =
      entityAny.userId || (entityAny.user && (entityAny.user as Record<string, unknown>).id);

    if (!ownerId || ownerId !== user.id) {
      throw new ForbiddenException(`You do not own this resource`);
    }

    return true;
  }
}
