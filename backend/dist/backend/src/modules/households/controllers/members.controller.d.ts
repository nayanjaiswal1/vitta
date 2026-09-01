import { MembershipService } from '../services/membership.service';
import { UpdateMemberDto } from '../dto/update-member.dto';
export declare class MembersController {
    private readonly membershipService;
    constructor(membershipService: MembershipService);
    listMembers(householdId: string, req: any): Promise<import("../entities/household-membership.entity").HouseholdMembership[]>;
    getMember(householdId: string, memberId: string, req: any): Promise<import("../entities/household-membership.entity").HouseholdMembership>;
    updateMember(householdId: string, memberId: string, updateMemberDto: UpdateMemberDto, req: any): Promise<import("../entities/household-membership.entity").HouseholdMembership>;
    removeMember(householdId: string, memberId: string, req: any): Promise<{
        message: string;
    }>;
    leaveHousehold(householdId: string, req: any): Promise<{
        message: string;
    }>;
    suspendMember(householdId: string, memberId: string, req: any): Promise<void>;
    unsuspendMember(householdId: string, memberId: string, req: any): Promise<void>;
}
