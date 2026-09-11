import { GroupsService } from './groups.service';
import { GroupCommentsService } from './group-comments.service';
import { RecurringGroupTransactionsService } from './recurring-group-transactions.service';
import { GroupBudgetsService } from './group-budgets.service';
import { CreateGroupDto, UpdateGroupDto, AddMemberDto } from './dto/group.dto';
import { CreateGroupTransactionDto, UpdateGroupTransactionDto, SettleUpDto } from './dto/group-transaction.dto';
import { CreateGroupCommentDto, UpdateGroupCommentDto } from './dto/group-comment.dto';
import { CreateRecurringGroupTransactionDto, UpdateRecurringGroupTransactionDto } from './dto/recurring-group-transaction.dto';
import { CreateGroupBudgetDto, UpdateGroupBudgetDto } from './dto/group-budget.dto';
export declare class GroupsController {
    private readonly groupsService;
    private readonly groupCommentsService;
    private readonly recurringTransactionsService;
    private readonly groupBudgetsService;
    constructor(groupsService: GroupsService, groupCommentsService: GroupCommentsService, recurringTransactionsService: RecurringGroupTransactionsService, groupBudgetsService: GroupBudgetsService);
    create(userId: string, createDto: CreateGroupDto): Promise<import("../../database/entities").LedgerGroup>;
    findAll(userId: string, search?: string, limit?: number, offset?: number, sortByRecent?: string): Promise<import("../../database/entities").LedgerGroup[]>;
    getUnifiedBalances(userId: string): Promise<{
        groups: {
            groupId: string;
            groupName: string;
            balance: number;
            owes: number;
            isOwed: number;
            memberCount: number;
        }[];
        summary: {
            totalOwed: number;
            totalOwing: number;
            netPosition: number;
        };
    }>;
    findOne(id: string, userId: string): Promise<import("../../database/entities").LedgerGroup>;
    update(id: string, userId: string, updateDto: UpdateGroupDto): Promise<import("../../database/entities").LedgerGroup>;
    remove(id: string, userId: string): Promise<import("../../database/entities").LedgerGroup>;
    getMembers(id: string, userId: string): Promise<import("../../database/entities").LedgerGroupMember[]>;
    addMember(id: string, userId: string, addMemberDto: AddMemberDto): Promise<import("../../database/entities").LedgerGroupMember>;
    removeMember(id: string, memberId: string, userId: string): Promise<import("../../database/entities").LedgerGroupMember>;
    getTransactions(id: string, userId: string): Promise<import("../../database/entities").LedgerEntry[]>;
    addTransaction(id: string, userId: string, createDto: CreateGroupTransactionDto): Promise<import("../../database/entities").LedgerEntry>;
    updateTransaction(id: string, transactionId: string, userId: string, updateDto: UpdateGroupTransactionDto): Promise<import("../../database/entities").LedgerEntry>;
    deleteTransaction(id: string, transactionId: string, userId: string): Promise<import("../../database/entities").LedgerEntry>;
    getBalances(id: string, userId: string): Promise<{
        userId: string;
        memberId: string;
        name: string;
        balance: number;
        owes: number;
        isOwed: number;
    }[]>;
    getSettlements(id: string, userId: string): Promise<{
        from: string;
        fromId: string;
        fromName: string;
        to: string;
        toId: string;
        toName: string;
        amount: number;
    }[]>;
    settleUp(id: string, userId: string, settleDto: SettleUpDto): Promise<import("../../database/entities").LedgerEntry>;
    getComments(id: string, userId: string): Promise<import("../../database/entities").LedgerComment[]>;
    createComment(id: string, userId: string, createDto: CreateGroupCommentDto): Promise<import("../../database/entities").LedgerComment>;
    updateComment(commentId: string, userId: string, updateDto: UpdateGroupCommentDto): Promise<import("../../database/entities").LedgerComment>;
    deleteComment(commentId: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getRecurringTransactions(id: string, userId: string): Promise<import("../../database/entities").RecurrenceRule[]>;
    createRecurringTransaction(id: string, userId: string, createDto: CreateRecurringGroupTransactionDto): Promise<import("../../database/entities").RecurrenceRule[]>;
    updateRecurringTransaction(recurringId: string, userId: string, updateDto: UpdateRecurringGroupTransactionDto): Promise<import("../../database/entities").RecurrenceRule>;
    deleteRecurringTransaction(recurringId: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
    pauseRecurringTransaction(recurringId: string, userId: string): Promise<import("../../database/entities").RecurrenceRule>;
    resumeRecurringTransaction(recurringId: string, userId: string): Promise<import("../../database/entities").RecurrenceRule>;
    getGroupBudgets(id: string, userId: string): Promise<import("../../database/entities").Budget[]>;
    createGroupBudget(id: string, userId: string, createDto: CreateGroupBudgetDto): Promise<import("../../database/entities").Budget[]>;
    getGroupBudget(budgetId: string, userId: string): Promise<import("../../database/entities").Budget>;
    getGroupBudgetProgress(budgetId: string, userId: string): Promise<{
        budget: import("../../database/entities").Budget;
        spent: number;
        amount: number;
        remaining: number;
        percentage: number;
        isOverBudget: boolean;
        isNearLimit: boolean;
    }>;
    updateGroupBudget(budgetId: string, userId: string, updateDto: UpdateGroupBudgetDto): Promise<import("../../database/entities").Budget>;
    deleteGroupBudget(budgetId: string, userId: string): Promise<{
        success: boolean;
        message: string;
    }>;
}
