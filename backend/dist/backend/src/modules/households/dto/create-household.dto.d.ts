export declare class CreateHouseholdDto {
    name: string;
    currency?: string;
    timezone?: string;
    defaultTransactionVisibility?: 'all' | 'admins_only' | 'owner_only';
    allowMemberHiding?: boolean;
    maxMembers?: number;
}
