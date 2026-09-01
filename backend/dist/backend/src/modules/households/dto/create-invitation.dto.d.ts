import { HouseholdRole } from '../entities/household-membership.entity';
export declare class CreateInvitationDto {
    email: string;
    role: HouseholdRole;
    message?: string;
}
