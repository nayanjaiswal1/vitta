import { AccountsService } from './accounts.service';
import { CreateAccountDto, UpdateAccountDto } from './dto/account.dto';
export declare class AccountsController {
    private readonly accountsService;
    constructor(accountsService: AccountsService);
    create(userId: string, createDto: CreateAccountDto): Promise<import("./entities/account.entity").Account>;
    findAll(userId: string, searchTerm?: string, accountType?: string, reconciliationStatus?: string, minBalance?: string, maxBalance?: string, page?: string, limit?: string, sortBy?: string, sortOrder?: string, includeArchived?: string): Promise<{
        accounts: (import("./entities/account.entity").Account & {
            statementPassword: string | null;
        })[];
        summary: {
            totalAccounts: number;
            totalBalance: number;
        };
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
            hasNextPage: boolean;
        };
    }>;
    findOne(id: string, userId: string): Promise<import("./entities/account.entity").Account & {
        statementPassword: string | null;
    }>;
    update(id: string, userId: string, updateDto: UpdateAccountDto): Promise<import("./entities/account.entity").Account>;
    archive(id: string, userId: string): Promise<import("./entities/account.entity").Account>;
    restore(id: string, userId: string): Promise<import("./entities/account.entity").Account>;
    hardDelete(id: string, userId: string): Promise<{
        deleted: boolean;
    }>;
}
