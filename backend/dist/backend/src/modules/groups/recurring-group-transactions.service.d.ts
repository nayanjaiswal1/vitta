import { Repository } from 'typeorm';
import { RecurrenceRule, LedgerGroupMember, LedgerEntry } from '@database/entities';
import { CreateRecurringGroupTransactionDto, UpdateRecurringGroupTransactionDto } from './dto/recurring-group-transaction.dto';
export declare class RecurringGroupTransactionsService {
    private recurringRepository;
    private transactionRepository;
    private memberRepository;
    private readonly logger;
    constructor(recurringRepository: Repository<RecurrenceRule>, transactionRepository: Repository<LedgerEntry>, memberRepository: Repository<LedgerGroupMember>);
    create(groupId: string, userId: string, createDto: CreateRecurringGroupTransactionDto): Promise<RecurrenceRule[]>;
    findAll(groupId: string, userId: string): Promise<RecurrenceRule[]>;
    findOne(id: string, userId: string): Promise<RecurrenceRule>;
    update(id: string, userId: string, updateDto: UpdateRecurringGroupTransactionDto): Promise<RecurrenceRule>;
    remove(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    pause(id: string, userId: string): Promise<RecurrenceRule>;
    resume(id: string, userId: string): Promise<RecurrenceRule>;
    processRecurringTransactions(): Promise<void>;
    private checkMemberAccess;
}
