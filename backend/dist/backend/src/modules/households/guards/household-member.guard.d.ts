import { CanActivate, ExecutionContext } from '@nestjs/common';
import { MembershipService } from '../services/membership.service';
export declare class HouseholdMemberGuard implements CanActivate {
    private readonly membershipService;
    constructor(membershipService: MembershipService);
    canActivate(context: ExecutionContext): Promise<boolean>;
}
