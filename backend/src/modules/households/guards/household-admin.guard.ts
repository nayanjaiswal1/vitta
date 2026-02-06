import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { HouseholdMemberGuard } from './household-member.guard';
import { MembershipService } from '../services/membership.service';
import { HouseholdRole } from '../entities/household-membership.entity';

@Injectable()
export class HouseholdAdminGuard extends HouseholdMemberGuard implements CanActivate {
  constructor(membershipService: MembershipService) {
    super(membershipService);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // First check if user is a member
    await super.canActivate(context);

    const request = context.switchToHttp().getRequest();
    const membership = request.membership;

    // Check if user has admin role (OWNER or CO_ADMIN)
    if (membership.role !== HouseholdRole.OWNER && membership.role !== HouseholdRole.CO_ADMIN) {
      throw new ForbiddenException('Only household owners and co-admins can perform this action');
    }

    return true;
  }
}
