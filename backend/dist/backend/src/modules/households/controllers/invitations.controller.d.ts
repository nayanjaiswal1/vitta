import { InvitationService } from '../services/invitation.service';
import { CreateInvitationDto } from '../dto/create-invitation.dto';
export declare class InvitationsController {
    private readonly invitationService;
    constructor(invitationService: InvitationService);
    createInvitation(householdId: string, createInvitationDto: CreateInvitationDto, req: any): Promise<import("../entities/household-invitation.entity").HouseholdInvitation>;
    listInvitations(householdId: string, req: any): Promise<import("../entities/household-invitation.entity").HouseholdInvitation[]>;
    acceptInvitation(token: string, req: any): Promise<import("../entities/household-membership.entity").HouseholdMembership>;
    revokeInvitation(householdId: string, id: string, req: any): Promise<{
        message: string;
    }>;
    getInvitation(token: string): Promise<import("../entities/household-invitation.entity").HouseholdInvitation>;
}
