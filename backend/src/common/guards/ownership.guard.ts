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

    // Support @OwnerParam decorator for declarative parameter specification
    const ownerParam = this.reflector.get<string>(OWNERSHIP_KEY + ':param', context.getHandler());
    const ownerField = this.reflector.get<string>(OWNERSHIP_KEY + ':field', context.getHandler());

    // Use decorator value if provided, otherwise fall back to metadata
    const idParam = ownerParam || ownershipMetadata.idParam || 'id';
    const entityId = request.params[idParam];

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

    // Support custom owner field via @OwnerField decorator or metadata
    const fieldToCheck = ownerField || ownershipMetadata.ownerField || 'userId';

    // Most entities have userId or user relation
    const entityAny = entity as Record<string, unknown>;
    const ownerId =
      entityAny[fieldToCheck] || (entityAny.user && (entityAny.user as Record<string, unknown>).id);

    if (!ownerId || ownerId !== user.id) {
      throw new ForbiddenException(`You do not own this resource`);
    }

    return true;
  }
}
