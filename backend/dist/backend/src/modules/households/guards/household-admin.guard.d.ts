import { CanActivate, ExecutionContext } from '@nestjs/common';
import { HouseholdMemberGuard } from './household-member.guard';
import { MembershipService } from '../services/membership.service';
export declare class HouseholdAdminGuard extends HouseholdMemberGuard implements CanActivate {
    constructor(membershipService: MembershipService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
