import { Repository } from 'typeorm';
import { Budget, LedgerGroupMember, LedgerEntry } from '@database/entities';
import { CreateGroupBudgetDto, UpdateGroupBudgetDto } from './dto/group-budget.dto';
export declare class GroupBudgetsService {
    private budgetRepository;
    private memberRepository;
    private transactionRepository;
    constructor(budgetRepository: Repository<Budget>, memberRepository: Repository<LedgerGroupMember>, transactionRepository: Repository<LedgerEntry>);
    create(groupId: string, userId: string, createDto: CreateGroupBudgetDto): Promise<Budget[]>;
    findAll(groupId: string, userId: string): Promise<Budget[]>;
    findOne(id: string, userId: string): Promise<Budget>;
    update(id: string, userId: string, updateDto: UpdateGroupBudgetDto): Promise<Budget>;
    remove(id: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getProgress(id: string, userId: string): Promise<{
        budget: Budget;
        spent: number;
        amount: number;
        remaining: number;
        percentage: number;
        isOverBudget: boolean;
        isNearLimit: boolean;
    }>;
    private checkMemberAccess;
}
