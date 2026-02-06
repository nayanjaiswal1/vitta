import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { MembershipService } from '../services/membership.service';
import { MembershipStatus } from '../entities/household-membership.entity';

@Injectable()
export class HouseholdMemberGuard implements CanActivate {
  constructor(private readonly membershipService: MembershipService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userId = request.user?.id;
    const householdId = request.params.householdId || request.body?.householdId;

    if (!userId) {
      throw new ForbiddenException('User not authenticated');
    }

    if (!householdId) {
      throw new ForbiddenException('Household ID not provided');
    }

    // Get membership
    const membership = await this.membershipService.getMembership(householdId, userId);

    if (!membership) {
      throw new NotFoundException('Membership not found or you are not a member of this household');
    }

    // Check if membership is active
    if (membership.status !== MembershipStatus.ACTIVE) {
      throw new ForbiddenException(
        `Your membership is ${membership.status.toLowerCase()}. Only active members can access this resource.`,
      );
    }

    // Attach membership to request for use in controllers
    request.membership = membership;

    return true;
  }
}
