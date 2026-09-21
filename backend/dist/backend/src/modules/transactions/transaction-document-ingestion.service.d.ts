import { EntityManager, Repository } from 'typeorm';
import { Account, DocumentProcessingRequest, DocumentProcessingResponse, Transaction, TransactionLineItem, TransactionSource, TransactionType } from '@database/entities';
import { ParsedTransaction } from '../import/bank-statement-regex-parser.service';
import { TransactionsService } from './transactions.service';
import { TransactionScope, TransactionStatus } from './dto/transaction.dto';
interface StatementImportParams {
    userId: string;
    accountId: string;
    request: DocumentProcessingRequest;
    response: DocumentProcessingResponse;
    parsedTransactions: ParsedTransaction[];
}
interface ConfirmDocumentExpenseParams {
    userId: string;
    requestId: string;
    responseId?: string;
    accountId: string;
    extractedData?: Record<string, any>;
}
export declare class TransactionDocumentIngestionService {
    private readonly transactionRepository;
    private readonly requestRepository;
    private readonly responseRepository;
    private readonly lineItemRepository;
    private readonly transactionsService;
    constructor(transactionRepository: Repository<Transaction>, requestRepository: Repository<DocumentProcessingRequest>, responseRepository: Repository<DocumentProcessingResponse>, lineItemRepository: Repository<TransactionLineItem>, transactionsService: TransactionsService);
    importStatementTransactions(params: StatementImportParams): Promise<{
        transactions: Transaction[];
        importedCount: number;
        duplicateCount: number;
        idempotent: boolean;
    }>;
    importStatementTransactionsInManager(manager: EntityManager, params: StatementImportParams): Promise<Transaction[]>;
    confirmDocumentExpense(params: ConfirmDocumentExpenseParams): Promise<{
        transaction: {
            direction: TransactionType;
            scope: TransactionScope;
            status: TransactionStatus;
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
            documentSummary: Record<string, any> | DocumentProcessingResponse;
            collaboration: {
                contextType: "family" | "group" | "lend" | "borrow" | TransactionScope.SHARED | TransactionScope.GROUP | TransactionScope.FAMILY | TransactionScope.LEND | TransactionScope.BORROW | "shared";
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
            account: Account;
            categoryId: string | null;
            category: import("@database/entities").Category | null;
            description: string;
            amount: number;
            type: TransactionType;
            date: Date;
            currency: string;
            sourceKind: TransactionSource;
            sourceRef: string | null;
            notes: string | null;
            location: string | null;
            referenceNumber: string | null;
            aiDisplayName: string | null;
            aiIconKey: string | null;
            transferToAccountId: string | null;
            transferToAccount: Account | null;
            transferPairId: string | null;
            transferPair: Transaction | null;
            mergedIntoId: string | null;
            mergedInto: Transaction | null;
            mergedAt: Date | null;
            duplicateExclusionIds: string[];
            documentRequestId: string | null;
            documentRequest: DocumentProcessingRequest | null;
            recurrenceRuleId: string | null;
            recurrenceRule: import("@database/entities").RecurrenceRule | null;
            ledgerEntryId: string | null;
            ledgerEntry: import("@database/entities").LedgerEntry | null;
            metadata: Record<string, unknown> | null;
            createdByUserId: string;
            createdByUser: import("@database/entities").User;
            updatedByUserId: string | null;
            updatedByUser: import("@database/entities").User | null;
            lineItems: TransactionLineItem[];
            tagLinks: import("@database/entities").TransactionTag[];
            version: number;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
        expenses: TransactionLineItem[];
        request: DocumentProcessingRequest;
        response: DocumentProcessingResponse;
        idempotent: boolean;
    }>;
    private normalizeStatementTransactions;
    private normalizeDocumentTransaction;
    private createLineItemsInManager;
    private getDocumentResponse;
    private buildDocumentNotes;
    private normalizeDateValue;
    private normalizeExpenseAmount;
}
export {};
