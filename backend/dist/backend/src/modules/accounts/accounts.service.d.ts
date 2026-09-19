import { Repository, DataSource } from 'typeorm';
import { Account } from '@database/entities';
import { AuditService } from '../audit/audit.service';
import { CreateAccountDto, UpdateAccountDto } from './dto/account.dto';
export interface AccountFilters {
    searchTerm?: string;
    accountType?: string;
    reconciliationStatus?: string;
    minBalance?: number;
    maxBalance?: number;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    includeArchived?: boolean;
}
export declare class AccountsService {
    private accountRepository;
    private dataSource;
    private auditService;
    private readonly logger;
    private readonly SORTABLE_COLUMNS;
    constructor(accountRepository: Repository<Account>, dataSource: DataSource, auditService: AuditService);
    create(userId: string, createDto: CreateAccountDto): Promise<Account>;
    findAll(userId: string, filters?: AccountFilters): Promise<{
        accounts: (Account & {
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
    findOne(id: string, userId: string, opts?: {
        includeInactive?: boolean;
    }): Promise<Account & {
        statementPassword: string | null;
    }>;
    update(id: string, userId: string, updateDto: UpdateAccountDto): Promise<Account>;
    archive(id: string, userId: string): Promise<Account>;
    restore(id: string, userId: string): Promise<Account>;
    hardDelete(id: string, userId: string): Promise<{
        deleted: boolean;
    }>;
    getSummary(userId: string): Promise<{
        totalAccounts: number;
        totalBalance: number;
    }>;
    updateBalance(accountId: string, amount: number, userId: string): Promise<import("typeorm").UpdateResult>;
    getStatementPassword(accountId: string, userId: string): Promise<string | null>;
    saveStatementPassword(accountId: string, userId: string, password: string): Promise<void>;
    createTempAccount(userId: string, source: string, accountInfo: {
        name?: string;
        type?: string;
        accountNumber?: string;
        bankName?: string;
    }): Promise<Account>;
    linkTempAccount(userId: string, tempAccountId: string, targetAccountId: string): Promise<{
        movedTransactions: number;
    }>;
    convertTempToPermanent(userId: string, tempAccountId: string): Promise<Account>;
    getTempAccounts(userId: string): Promise<Account[]>;
    private decryptAccountPassword;
}
