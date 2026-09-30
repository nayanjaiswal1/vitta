import { DataSource, Repository } from 'typeorm';
import { LedgerGroup, LedgerGroupMember, LedgerEntry, LedgerMemberRole, Transaction } from '@database/entities';
import { CreateGroupDto, UpdateGroupDto, AddMemberDto } from './dto/group.dto';
import { CreateGroupTransactionDto, UpdateGroupTransactionDto, SettleUpDto } from './dto/group-transaction.dto';
import { SplitTransactionDto } from './dto/split-transaction.dto';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { TransactionCollaborationService } from '../transactions/transaction-collaboration.service';
export declare class GroupsService {
    private groupRepository;
    private memberRepository;
    private transactionRepository;
    private sourceTransactionRepository;
    private dataSource;
    private notificationsGateway;
    private readonly transactionCollaborationService;
    constructor(groupRepository: Repository<LedgerGroup>, memberRepository: Repository<LedgerGroupMember>, transactionRepository: Repository<LedgerEntry>, sourceTransactionRepository: Repository<Transaction>, dataSource: DataSource, notificationsGateway: NotificationsGateway, transactionCollaborationService: TransactionCollaborationService);
    private broadcastGroupEvent;
    create(userId: string, createDto: CreateGroupDto): Promise<LedgerGroup>;
    findAll(userId: string, filters?: {
        search?: string;
        limit?: number;
        offset?: number;
        sortByRecent?: boolean;
    }): Promise<LedgerGroup[]>;
    private sortGroupsByRecentUse;
    findAllWithMembers(userId: string, filters?: {
        search?: string;
        limit?: number;
        sortByRecent?: boolean;
    }): Promise<LedgerGroup[]>;
    findOne(id: string, userId: string): Promise<LedgerGroup>;
    update(id: string, userId: string, updateDto: UpdateGroupDto): Promise<LedgerGroup>;
    remove(id: string, userId: string): Promise<LedgerGroup>;
    addMember(groupId: string, requestUserId: string, addMemberDto: AddMemberDto): Promise<LedgerGroupMember>;
    removeMember(groupId: string, requestUserId: string, memberUserId: string): Promise<LedgerGroupMember>;
    updateMemberRole(groupId: string, requestUserId: string, memberUserId: string, role: LedgerMemberRole): Promise<LedgerGroupMember>;
    getMembers(groupId: string, userId: string): Promise<LedgerGroupMember[]>;
    addTransaction(groupId: string, userId: string, createDto: CreateGroupTransactionDto): Promise<LedgerEntry>;
    getTransactions(groupId: string, userId: string): Promise<LedgerEntry[]>;
    updateTransaction(groupId: string, transactionId: string, userId: string, updateDto: UpdateGroupTransactionDto): Promise<LedgerEntry>;
    deleteTransaction(groupId: string, transactionId: string, userId: string): Promise<LedgerEntry>;
    settleUp(groupId: string, userId: string, settleDto: SettleUpDto): Promise<LedgerEntry>;
    getBalances(groupId: string, userId: string): Promise<{
        userId: string;
        memberId: string;
        name: string;
        balance: number;
        owes: number;
        isOwed: number;
    }[]>;
    getSettlementSuggestions(groupId: string, userId: string): Promise<{
        from: string;
        fromId: string;
        fromName: string;
        to: string;
        toId: string;
        toName: string;
        amount: number;
    }[]>;
    private checkMemberAccess;
    private assertGroupEditable;
    private checkAdminAccess;
    createWithExternalContact(userId: string, data: {
        name: string;
        description?: string;
        currency?: string;
        externalContact: {
            name: string;
            email?: string;
            phone?: string;
        };
        initialTransaction?: {
            description: string;
            amount: number;
            date: Date;
            paidBy: string;
            notes?: string;
            attachments?: string[];
        };
    }): Promise<LedgerGroup>;
    splitTransaction(userId: string, transactionId: string, dto: SplitTransactionDto): Promise<LedgerEntry>;
    deleteSplit(userId: string, transactionId: string): Promise<{
        success: boolean;
    }>;
    private loadExistingGroupForSplit;
    private createGroupForSplit;
    private computeItemizedSplit;
    private resolveAmountOverrides;
    private splitEqually;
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
    recalculateMemberBalances(groupId: string): Promise<{
        participants: {
            isPayer: boolean;
            paidAmount: number;
            owedAmount: number;
            netBalance: number;
            id: string;
            kind: "user" | "contact" | "ad_hoc";
            userId: string;
            contactId: string;
            displayName: string;
            isOwner: boolean;
            shareValue: number;
            protectedFields: string[];
        }[];
        balanceSummary: {
            participants: {
                participantId: string;
                displayName: string;
                paidAmount: number;
                owedAmount: number;
                netBalance: number;
                outstandingBalance: number;
                payable: number;
                receivable: number;
            }[];
            totalOutstanding: number;
            totalReceivable: number;
            totalPayable: number;
            settlementCount: number;
            isSettled: boolean;
        };
        settlementRecords: {
            id: string;
            fromParticipantId: string;
            toParticipantId: string;
            amount: number;
            currency: string;
            note: string;
            recordedByUserId: string;
            recordedAt: string;
        }[];
        settlementSuggestions: {
            fromParticipantId: string;
            toParticipantId: string;
            amount: number;
            currency?: string | null;
        }[];
    }>;
    private buildGroupLedger;
    private mapGroupSettlementRecords;
    private loadGroupMembers;
    private assertSplitsSumToAmount;
    private persistSplits;
    private resolveGroupParticipantId;
    private getOutstandingBalance;
}
