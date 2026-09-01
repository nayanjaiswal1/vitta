export declare enum SearchType {
    EMAIL = "email",
    PHONE = "phone",
    NAME = "name"
}
export declare class UserSearchDto {
    searchTerm: string;
    searchType: SearchType;
}
export declare class UserSearchResultDto {
    status: 'EXISTING_FRIEND' | 'USER_EXISTS_NOT_FRIEND' | 'USER_NOT_FOUND_INVITED' | 'USER_INACTIVE';
    user?: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
        phone?: string;
        photoUrl?: string;
        isVerified: boolean;
    };
    connection?: {
        id: string;
        type: string;
        status: string;
        since: Date;
    };
    canAddDirectly: boolean;
    requiresInvitation?: boolean;
    canAddAsPlaceholder?: boolean;
    sharedHistory?: {
        totalExpenses: number;
        totalAmount: number;
        lastExpense?: Date;
    };
}
export declare class InviteUserDto {
    email: string;
    phone?: string;
    invitedName?: string;
    type: 'lend_borrow' | 'group_expense' | 'app_invite';
    metadata?: any;
    message?: string;
}
