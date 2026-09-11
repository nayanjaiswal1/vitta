import { LedgerGroupType, LedgerSplitType } from '@database/entities';
export declare class SplitParticipantDto {
    userId?: string;
    displayName?: string;
    email?: string;
    phone?: string;
}
export declare class NewSplitGroupDto {
    name: string;
    type?: LedgerGroupType;
    participants: SplitParticipantDto[];
}
export declare class SplitAllocationDto {
    lineItemId: string;
    memberIds: string[];
    amounts?: Record<string, number>;
}
export declare class SplitTransactionDto {
    groupId?: string;
    newGroup?: NewSplitGroupDto;
    paidByMemberId?: string;
    splitType: LedgerSplitType;
    categoryId?: string;
    allocations?: SplitAllocationDto[];
    splits?: Record<string, number>;
}
