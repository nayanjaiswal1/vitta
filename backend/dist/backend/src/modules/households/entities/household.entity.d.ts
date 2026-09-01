import { User } from '@modules/auth/entities/user.entity';
import { HouseholdMembership } from './household-membership.entity';
import { HouseholdAccount } from './household-account.entity';
export declare class Household {
    id: string;
    name: string;
    createdBy: string;
    owner: User;
    currency: string;
    timezone: string;
    defaultTransactionVisibility: 'all' | 'admins_only' | 'owner_only';
    allowMemberHiding: boolean;
    maxMembers: number;
    metadata: Record<string, unknown>;
    version: number;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
    memberships: HouseholdMembership[];
    accounts: HouseholdAccount[];
}
