export declare class CreateGroupDto {
    name: string;
    description?: string;
    icon?: string;
    color?: string;
    currency?: string;
}
export declare class UpdateGroupDto {
    name?: string;
    description?: string;
    icon?: string;
    color?: string;
    isActive?: boolean;
}
export declare class AddMemberDto {
    userId: string;
    role?: 'admin' | 'member';
}
