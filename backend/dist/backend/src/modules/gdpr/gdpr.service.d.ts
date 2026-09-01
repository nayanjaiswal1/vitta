import { Repository, DataSource } from 'typeorm';
import { User, Account, Transaction, Category, Tag, Budget, LedgerGroupMember, LedgerGroup, LedgerEntry, InvestmentLot, Notification, Reminder, EmailConnection, ImportLog, Session, AuditLog, DeletedUser, LedgerMemberRole } from '@database/entities';
export declare class GdprService {
    private userRepository;
    private accountRepository;
    private transactionRepository;
    private categoryRepository;
    private tagRepository;
    private budgetRepository;
    private groupMemberRepository;
    private groupRepository;
    private groupTransactionRepository;
    private investmentRepository;
    private lendBorrowRepository;
    private notificationRepository;
    private reminderRepository;
    private emailConnectionRepository;
    private importLogRepository;
    private sessionRepository;
    private auditLogRepository;
    private deletedUserRepository;
    private dataSource;
    constructor(userRepository: Repository<User>, accountRepository: Repository<Account>, transactionRepository: Repository<Transaction>, categoryRepository: Repository<Category>, tagRepository: Repository<Tag>, budgetRepository: Repository<Budget>, groupMemberRepository: Repository<LedgerGroupMember>, groupRepository: Repository<LedgerGroup>, groupTransactionRepository: Repository<LedgerEntry>, investmentRepository: Repository<InvestmentLot>, lendBorrowRepository: Repository<LedgerEntry>, notificationRepository: Repository<Notification>, reminderRepository: Repository<Reminder>, emailConnectionRepository: Repository<EmailConnection>, importLogRepository: Repository<ImportLog>, sessionRepository: Repository<Session>, auditLogRepository: Repository<AuditLog>, deletedUserRepository: Repository<DeletedUser>, dataSource: DataSource);
    exportUserData(userId: string): Promise<{
        metadata: {
            exportDate: string;
            userId: string;
            version: string;
        };
        user: {
            id: string;
            email: string;
            firstName: string;
            lastName: string;
            photoUrl: string;
            role: import("@database/entities").UserRole;
            subscriptionTier: any;
            subscriptionExpiry: any;
            language: string;
            region: string;
            currency: string;
            isActive: boolean;
            emailVerified: boolean;
            twoFactorEnabled: boolean;
            lastLoginAt: Date;
            createdAt: Date;
            updatedAt: Date;
        };
        accounts: {
            id: string;
            name: string;
            type: import("@database/entities").AccountType;
            balance: number;
            currency: string;
            isActive: boolean;
            createdAt: Date;
            updatedAt: Date;
        }[];
        transactions: {
            id: string;
            type: import("@database/entities").TransactionType;
            amount: number;
            description: string;
            date: Date;
            accountId: any;
            categoryId: any;
            categoryName: any;
            tags: any;
            source: import("@database/entities").TransactionSource;
            notes: string;
            location: string;
            createdAt: Date;
            updatedAt: Date;
        }[];
        categories: {
            id: string;
            name: string;
            type: any;
            icon: string;
            color: string;
            parentId: string;
            createdAt: Date;
            updatedAt: Date;
        }[];
        tags: {
            id: string;
            name: string;
            color: string;
            createdAt: Date;
            updatedAt: Date;
        }[];
        budgets: {
            id: string;
            name: string;
            amount: number;
            period: import("@database/entities").RecurrencePeriod;
            type: any;
            categoryId: string;
            categoryName: string;
            startDate: Date;
            endDate: Date;
            alertThreshold: any;
            createdAt: Date;
            updatedAt: Date;
        }[];
        groups: {
            id: string;
            name: string;
            description: string;
            memberRole: LedgerMemberRole;
            joinedAt: Date;
        }[];
        groupTransactions: {
            id: string;
            groupId: string;
            description: string;
            amount: number;
            paidBy: any;
            splitType: any;
            date: Date;
            createdAt: Date;
        }[];
        investments: {
            id: string;
            name: string;
            type: import("@database/entities").InvestmentInstrument;
            symbol: any;
            quantity: any;
            purchasePrice: any;
            currentPrice: any;
            purchaseDate: any;
            createdAt: Date;
            updatedAt: Date;
        }[];
        lendBorrowRecords: {
            id: string;
            type: any;
            amount: number;
            partyName: any;
            description: string;
            dueDate: any;
            status: any;
            paidAmount: any;
            createdAt: Date;
            updatedAt: Date;
        }[];
        notifications: {
            id: string;
            type: any;
            title: string;
            message: any;
            status: import("@database/entities").NotificationStatus;
            createdAt: Date;
        }[];
        reminders: {
            id: string;
            type: any;
            title: string;
            description: string;
            dueDate: Date;
            frequency: any;
            status: import("@database/entities").ReminderStatus;
            createdAt: Date;
            updatedAt: Date;
        }[];
        emailConnections: {
            id: string;
            provider: import("@database/entities").EmailProvider;
            email: string;
            isActive: boolean;
            lastSyncedAt: any;
            createdAt: Date;
        }[];
        importLogs: {
            id: string;
            fileName: string;
            fileType: import("@database/entities").ImportSourceKind;
            status: import("@database/entities").ImportStatus;
            recordsImported: any;
            recordsFailed: any;
            createdAt: Date;
        }[];
        sessions: {
            id: string;
            userAgent: any;
            ipAddress: string;
            deviceInfo: import("@database/entities").SessionDeviceInfo;
            lastActivityAt: any;
            createdAt: Date;
        }[];
        auditLogs: {
            id: string;
            action: import("@database/entities").AuditAction;
            resource: any;
            resourceId: any;
            details: any;
            ipAddress: string;
            userAgent: string;
            createdAt: Date;
        }[];
    }>;
    deleteUserAccount(userId: string, password: string, reason?: string): Promise<{
        message: string;
        deletedAt: string;
    }>;
}
