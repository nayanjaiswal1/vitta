import { SoftDeletableEntity } from '../common/base.entity';
import { HouseholdMember } from './household-member.entity';
import { User } from './user.entity';
export declare class Household extends SoftDeletableEntity {
    name: string;
    description: string | null;
    currency: string;
    timezone: string;
    maxMembers: number;
    isActive: boolean;
    ownerUserId: string;
    ownerUser: User;
    members: HouseholdMember[];
}
