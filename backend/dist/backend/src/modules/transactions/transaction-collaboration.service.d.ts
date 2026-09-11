import { TransactionScope } from './dto/transaction.dto';
type SplitMethod = 'equal' | 'exact' | 'percentage' | 'shares';
type ParticipantKind = 'user' | 'contact' | 'ad_hoc';
interface CollaborationParticipantInput {
    id?: string;
    kind?: ParticipantKind;
    userId?: string | null;
    contactId?: string | null;
    displayName?: string;
    isOwner?: boolean;
    isPayer?: boolean;
    paidAmount?: number;
    owedAmount?: number;
    netBalance?: number;
    shareValue?: number;
    protectedFields?: string[];
}
interface SettlementRecordInput {
    id?: string;
    fromParticipantId: string;
    toParticipantId: string;
    amount: number;
    currency?: string | null;
    note?: string | null;
    recordedByUserId?: string | null;
    recordedAt?: string;
}
interface LedgerEntryInput {
    payerParticipantId: string;
    amount: number;
    owedAmounts: Record<string, number>;
}
interface CollaborationInput {
    contextType?: 'shared' | 'group' | 'family' | 'lend' | 'borrow';
    contextId?: string | null;
    payerParticipantId?: string | null;
    splitMethod?: SplitMethod;
    participants?: CollaborationParticipantInput[];
    totals?: {
        paid?: number;
        owed?: number;
        outstanding?: number;
    };
    settlementRecords?: SettlementRecordInput[];
    balanceSummary?: unknown;
    settlementSuggestions?: unknown;
}
export declare class TransactionCollaborationService {
    private readonly epsilon;
    summarizeLedger(options: {
        participants: CollaborationParticipantInput[];
        entries: LedgerEntryInput[];
        settlementRecords?: SettlementRecordInput[];
        currency?: string | null;
    }): {
        participants: {
            isPayer: boolean;
            paidAmount: number;
            owedAmount: number;
            netBalance: number;
            id: string;
            kind: ParticipantKind;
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
    };
    normalizeCollaboration(collaboration: CollaborationInput | null | undefined, options: {
        amount: number;
        scope: TransactionScope;
        ownerUserId: string;
        currency?: string | null;
    }): {
        contextType: "family" | TransactionScope.SHARED | TransactionScope.GROUP | TransactionScope.FAMILY | TransactionScope.LEND | TransactionScope.BORROW | "shared" | "group" | "lend" | "borrow";
        contextId: string;
        payerParticipantId: string;
        splitMethod: SplitMethod;
        participants: {
            isPayer: boolean;
            paidAmount: number;
            owedAmount: number;
            netBalance: number;
            id: string;
            kind: ParticipantKind;
            userId: string;
            contactId: string;
            displayName: string;
            isOwner: boolean;
            shareValue: number;
            protectedFields: string[];
        }[];
        totals: {
            paid: number;
            owed: number;
            outstanding: number;
        };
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
    };
    appendSettlementRecord(collaboration: CollaborationInput | null | undefined, settlementRecord: SettlementRecordInput, options: {
        amount: number;
        scope: TransactionScope;
        ownerUserId: string;
        currency?: string | null;
    }): {
        contextType: "family" | TransactionScope.SHARED | TransactionScope.GROUP | TransactionScope.FAMILY | TransactionScope.LEND | TransactionScope.BORROW | "shared" | "group" | "lend" | "borrow";
        contextId: string;
        payerParticipantId: string;
        splitMethod: SplitMethod;
        participants: {
            isPayer: boolean;
            paidAmount: number;
            owedAmount: number;
            netBalance: number;
            id: string;
            kind: ParticipantKind;
            userId: string;
            contactId: string;
            displayName: string;
            isOwner: boolean;
            shareValue: number;
            protectedFields: string[];
        }[];
        totals: {
            paid: number;
            owed: number;
            outstanding: number;
        };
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
    };
    private normalizeParticipants;
    private deriveContextType;
    private resolvePayerParticipantId;
    private computePaidAmounts;
    private computeOwedAmounts;
    private computeEqualOwedAmounts;
    private computeExactOwedAmounts;
    private computePercentageOwedAmounts;
    private computeSharesOwedAmounts;
    private normalizeSettlementRecord;
    private computeBalanceSummary;
    private computeSettlementSuggestions;
    private approxEqual;
    private roundCurrency;
}
export {};
