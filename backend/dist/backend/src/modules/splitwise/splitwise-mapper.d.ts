import { LedgerEntryKind, LedgerGroupType } from '@database/entities';
import { SplitwiseExpense, SplitwiseFriend, SplitwiseGroup, SplitwiseUser } from './splitwise.client';
export interface LedgerGroupInput {
    name: string;
    type: LedgerGroupType;
    ownerUserId: string;
    participantCount: number;
    currency: string;
    splitwiseId: string;
}
export declare function mapSplitwiseGroupToLedgerGroupInput(group: SplitwiseGroup, ownerUserId: string): LedgerGroupInput;
export declare function mapSplitwiseFriendToLedgerGroupInput(friend: SplitwiseFriend, ownerUserId: string): LedgerGroupInput;
export declare function splitwiseUserDisplayName(user: SplitwiseUser): string;
export interface LedgerMemberInput {
    splitwiseId: string;
    userId: string | null;
    displayName: string | null;
    externalEmail: string | null;
}
export declare function mapSplitwiseUserToMemberInput(swUser: SplitwiseUser, linkedUserId: string | null): LedgerMemberInput;
export interface MappedEntrySplit {
    memberId: string;
    shareAmount: number;
}
export interface MappedEntry {
    paidByMemberId: string;
    amount: number;
    splits: MappedEntrySplit[];
}
export interface MappedExpense {
    splitwiseId: string;
    deleted: boolean;
    kind: LedgerEntryKind;
    description: string;
    currency: string;
    date: Date;
    categoryId: string | null;
    notes: string | null;
    entries: MappedEntry[];
}
export declare function mapSplitwiseExpense(expense: SplitwiseExpense, memberIdBySplitwiseUserId: Map<string, string>, categoryIdByLowerName: Map<string, string>): MappedExpense;
