export interface SplitwiseUser {
    id: number;
    first_name: string;
    last_name: string | null;
    email: string | null;
}
export interface SplitwiseGroup {
    id: number;
    name: string;
    members: SplitwiseUser[];
    updated_at?: string | null;
}
export interface SplitwiseFriend extends SplitwiseUser {
    balance?: {
        currency_code: string;
        amount: string;
    }[];
}
export interface SplitwiseExpenseUser {
    user: SplitwiseUser;
    user_id: number;
    paid_share: string;
    owed_share: string;
}
export interface SplitwiseExpense {
    id: number;
    group_id: number | null;
    description: string;
    details: string | null;
    payment: boolean;
    cost: string;
    currency_code: string;
    date: string;
    category: {
        id: number;
        name: string;
    } | null;
    deleted_at: string | null;
    updated_at: string;
    created_at: string;
    users: SplitwiseExpenseUser[];
}
interface GetExpensesParams {
    updated_after?: string;
    group_id?: number;
    limit?: number;
    offset?: number;
}
export declare class SplitwiseClient {
    private readonly logger;
    private request;
    getCurrentUser(accessToken: string): Promise<SplitwiseUser>;
    getGroups(accessToken: string): Promise<SplitwiseGroup[]>;
    getFriends(accessToken: string): Promise<SplitwiseFriend[]>;
    getExpenses(accessToken: string, params: GetExpensesParams): Promise<SplitwiseExpense[]>;
    getAllExpenses(accessToken: string, params: Omit<GetExpensesParams, 'limit' | 'offset'>): Promise<SplitwiseExpense[]>;
}
export {};
