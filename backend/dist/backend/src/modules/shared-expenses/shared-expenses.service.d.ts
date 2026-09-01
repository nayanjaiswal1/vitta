import { Repository, DataSource } from 'typeorm';
import { LedgerGroup, LedgerGroupMember, LedgerEntry } from '@database/entities';
type SharedExpenseType = string;
import { CreatePersonalDebtDto, CreateGroupExpenseDto, AddTransactionDto, UpdateSharedExpenseGroupDto } from './dto/shared-expense.dto';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';
export declare class SharedExpensesService {
    private groupRepository;
    private participantRepository;
    private transactionRepository;
    private dataSource;
    private readonly transactionCollaborationService;
    constructor(groupRepository: Repository<LedgerGroup>, participantRepository: Repository<LedgerGroupMember>, transactionRepository: Repository<LedgerEntry>, dataSource: DataSource, transactionCollaborationService: TransactionCollaborationService);
    findExistingOneToOne(userId: string, _otherPersonIdentifier: string): Promise<LedgerGroup | null>;
    createPersonalDebt(userId: string, dto: CreatePersonalDebtDto): Promise<LedgerGroup>;
    createGroupExpense(userId: string, dto: CreateGroupExpenseDto): Promise<LedgerGroup>;
    findAll(userId: string, _filters?: {
        isOneToOne?: boolean;
        type?: SharedExpenseType;
    }): Promise<LedgerGroup[]>;
    findOne(groupId: string, userId: string): Promise<LedgerGroup>;
    addTransaction(groupId: string, userId: string, dto: AddTransactionDto): Promise<LedgerEntry>;
    private recalculateBalances;
    update(groupId: string, userId: string, dto: UpdateSharedExpenseGroupDto): Promise<LedgerGroup>;
    remove(groupId: string, userId: string): Promise<void>;
    getConsolidatedDebts(userId: string): Promise<any[]>;
    private normalizeSharedExpenseSplits;
    private mapSharedExpenseSettlementRecords;
    private resolveSharedExpenseParticipantId;
}
export {};
