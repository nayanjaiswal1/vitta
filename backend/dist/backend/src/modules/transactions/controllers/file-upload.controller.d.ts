import { Response } from 'express';
import { TransactionsService } from '../transactions.service';
import { Transaction } from '@database/entities';
export declare class FileUploadController {
    private readonly transactionsService;
    constructor(transactionsService: TransactionsService);
    uploadFile(id: string, userId: string, files: Express.Multer.File[]): Promise<{
        direction: import("@database/entities").TransactionType;
        scope: import("../dto/transaction.dto").TransactionScope;
        status: import("../dto/transaction.dto").TransactionStatus;
        reviewRequired: boolean;
        reviewNotes: string;
        ownerUserId: string;
        merchantName: unknown;
        paidBy: {
            kind: "participant";
            id: string;
            name: string;
            userId: string;
            participants: {
                memberId: string;
                name: string;
                userId: string;
                shareAmount: number;
            }[];
            iconKey?: undefined;
        } | {
            kind: "account";
            id: string;
            name: string;
            iconKey: string;
            userId?: undefined;
            participants?: undefined;
        };
        documentSummary: Record<string, any> | import("@database/entities").DocumentProcessingResponse;
        collaboration: {
            contextType: "family" | "group" | "lend" | "borrow" | import("../dto/transaction.dto").TransactionScope.SHARED | import("../dto/transaction.dto").TransactionScope.GROUP | import("../dto/transaction.dto").TransactionScope.FAMILY | import("../dto/transaction.dto").TransactionScope.LEND | import("../dto/transaction.dto").TransactionScope.BORROW | "shared";
            contextId: string;
            payerParticipantId: string;
            splitMethod: "equal" | "percentage" | "exact" | "shares";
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
        tags: {
            id: string;
            name?: string;
        }[];
        attachments: any[];
        attachmentCount: number;
        activity: {
            id: string;
            action: import("@database/entities").AuditAction;
            actorUserId: string;
            description: any;
            createdAt: string;
            changes: {
                oldValues: Record<string, unknown>;
                newValues: Record<string, unknown>;
            };
        }[];
        userId: string;
        user: import("@database/entities").User;
        accountId: string;
        account: import("@database/entities").Account;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        description: string;
        amount: number;
        type: import("@database/entities").TransactionType;
        date: Date;
        currency: string;
        sourceKind: import("@database/entities").TransactionSource;
        sourceRef: string | null;
        notes: string | null;
        location: string | null;
        referenceNumber: string | null;
        aiDisplayName: string | null;
        aiIconKey: string | null;
        transferToAccountId: string | null;
        transferToAccount: import("@database/entities").Account | null;
        transferPairId: string | null;
        transferPair: Transaction | null;
        mergedIntoId: string | null;
        mergedInto: Transaction | null;
        mergedAt: Date | null;
        duplicateExclusionIds: string[];
        documentRequestId: string | null;
        documentRequest: import("@database/entities").DocumentProcessingRequest | null;
        recurrenceRuleId: string | null;
        recurrenceRule: import("@database/entities").RecurrenceRule | null;
        ledgerEntryId: string | null;
        ledgerEntry: import("@database/entities").LedgerEntry | null;
        metadata: Record<string, unknown> | null;
        createdByUserId: string;
        createdByUser: import("@database/entities").User;
        updatedByUserId: string | null;
        updatedByUser: import("@database/entities").User | null;
        lineItems: import("@database/entities").TransactionLineItem[];
        tagLinks: import("@database/entities").TransactionTag[];
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    uploadMultiple(id: string, userId: string, files: Express.Multer.File[]): Promise<{
        direction: import("@database/entities").TransactionType;
        scope: import("../dto/transaction.dto").TransactionScope;
        status: import("../dto/transaction.dto").TransactionStatus;
        reviewRequired: boolean;
        reviewNotes: string;
        ownerUserId: string;
        merchantName: unknown;
        paidBy: {
            kind: "participant";
            id: string;
            name: string;
            userId: string;
            participants: {
                memberId: string;
                name: string;
                userId: string;
                shareAmount: number;
            }[];
            iconKey?: undefined;
        } | {
            kind: "account";
            id: string;
            name: string;
            iconKey: string;
            userId?: undefined;
            participants?: undefined;
        };
        documentSummary: Record<string, any> | import("@database/entities").DocumentProcessingResponse;
        collaboration: {
            contextType: "family" | "group" | "lend" | "borrow" | import("../dto/transaction.dto").TransactionScope.SHARED | import("../dto/transaction.dto").TransactionScope.GROUP | import("../dto/transaction.dto").TransactionScope.FAMILY | import("../dto/transaction.dto").TransactionScope.LEND | import("../dto/transaction.dto").TransactionScope.BORROW | "shared";
            contextId: string;
            payerParticipantId: string;
            splitMethod: "equal" | "percentage" | "exact" | "shares";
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
        tags: {
            id: string;
            name?: string;
        }[];
        attachments: any[];
        attachmentCount: number;
        activity: {
            id: string;
            action: import("@database/entities").AuditAction;
            actorUserId: string;
            description: any;
            createdAt: string;
            changes: {
                oldValues: Record<string, unknown>;
                newValues: Record<string, unknown>;
            };
        }[];
        userId: string;
        user: import("@database/entities").User;
        accountId: string;
        account: import("@database/entities").Account;
        categoryId: string | null;
        category: import("@database/entities").Category | null;
        description: string;
        amount: number;
        type: import("@database/entities").TransactionType;
        date: Date;
        currency: string;
        sourceKind: import("@database/entities").TransactionSource;
        sourceRef: string | null;
        notes: string | null;
        location: string | null;
        referenceNumber: string | null;
        aiDisplayName: string | null;
        aiIconKey: string | null;
        transferToAccountId: string | null;
        transferToAccount: import("@database/entities").Account | null;
        transferPairId: string | null;
        transferPair: Transaction | null;
        mergedIntoId: string | null;
        mergedInto: Transaction | null;
        mergedAt: Date | null;
        duplicateExclusionIds: string[];
        documentRequestId: string | null;
        documentRequest: import("@database/entities").DocumentProcessingRequest | null;
        recurrenceRuleId: string | null;
        recurrenceRule: import("@database/entities").RecurrenceRule | null;
        ledgerEntryId: string | null;
        ledgerEntry: import("@database/entities").LedgerEntry | null;
        metadata: Record<string, unknown> | null;
        createdByUserId: string;
        createdByUser: import("@database/entities").User;
        updatedByUserId: string | null;
        updatedByUser: import("@database/entities").User | null;
        lineItems: import("@database/entities").TransactionLineItem[];
        tagLinks: import("@database/entities").TransactionTag[];
        version: number;
        deletedAt: Date | null;
        id: string;
        createdAt: Date;
        updatedAt: Date;
    }>;
    getFiles(id: string, userId: string): Promise<any[]>;
    getFile(id: string, fileId: string, userId: string): Promise<any>;
    deleteFile(id: string, fileId: string, userId: string): Promise<{
        success: boolean;
        deleted: any;
    }>;
    downloadFile(id: string, fileId: string, userId: string, res: Response): Promise<void | Response<any, Record<string, any>>>;
}
