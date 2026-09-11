import { Response } from 'express';
import { ChatService } from './chat.service';
import { SendMessageDto, ProcessCommandDto, ProcessDocumentDto, ConfirmProcessedDocumentDto, CreateConversationDto, UpdateConversationDto, GetConversationsDto, GetMessagesDto } from './dto/chat.dto';
export declare class ChatController {
    private readonly chatService;
    constructor(chatService: ChatService);
    createConversation(userId: string, dto: CreateConversationDto): Promise<{
        id: string;
        title: string;
        createdAt: Date;
        updatedAt: Date;
        lastMessageAt: Date;
        isArchived: boolean;
        metadata: Record<string, unknown>;
    }>;
    getConversations(userId: string, dto: GetConversationsDto): Promise<{
        data: {
            id: string;
            title: string;
            createdAt: Date;
            updatedAt: Date;
            lastMessageAt: Date;
            isArchived: boolean;
            metadata: Record<string, unknown>;
        }[];
        total: number;
        limit: number;
        offset: number;
    }>;
    getConversation(userId: string, conversationId: string): Promise<{
        id: string;
        title: string;
        createdAt: Date;
        updatedAt: Date;
        lastMessageAt: Date;
        isArchived: boolean;
        metadata: Record<string, unknown>;
    }>;
    updateConversation(userId: string, conversationId: string, dto: UpdateConversationDto): Promise<{
        id: string;
        title: string;
        createdAt: Date;
        updatedAt: Date;
        lastMessageAt: Date;
        isArchived: boolean;
        metadata: Record<string, unknown>;
    }>;
    deleteConversation(userId: string, conversationId: string): Promise<{
        message: string;
    }>;
    getConversationMessages(userId: string, conversationId: string, dto: GetMessagesDto): Promise<{
        data: {
            id: string;
            role: import("../../database/entities").ChatMessageRole;
            content: string;
            intent: any;
            confidence: any;
            parsedData: any;
            actionResult: any;
            metadata: Record<string, unknown>;
            createdAt: Date;
        }[];
        total: number;
        limit: number;
        offset: number;
    }>;
    sendMessage(userId: string, sendDto: SendMessageDto): Promise<{
        conversationId: string;
        message: string;
        intent: import("../nlp/dto/parsed-message.dto").MessageIntent;
        parsedData: {
            amount: number;
            description: string;
            mentions: string[];
            hashtags: string[];
            linkedEntities: import("../nlp/dto/parsed-message.dto").LinkedEntityDto[];
        };
        action: import("../nlp/dto/parsed-message.dto").MessageIntent;
        actionResult: any;
        suggestions: string[];
        confidence: number;
        timestamp: string;
    }>;
    streamMessage(userId: string, sendDto: SendMessageDto, res: Response): Promise<void>;
    getConversationHistory(userId: string, conversationId: string): Promise<{
        messages: any[];
        conversationId?: undefined;
    } | {
        conversationId: string;
        messages: import("./chat.service").ChatMessageDto[];
    }>;
    clearConversation(userId: string, conversationId: string): Promise<{
        message: string;
    }>;
    processCommand(userId: string, commandDto: ProcessCommandDto): Promise<{
        success: boolean;
        transaction: import("../../database/entities").Transaction;
        message: string;
        error?: undefined;
    } | {
        success: boolean;
        error: any;
        message: string;
        transaction?: undefined;
    } | {
        balance: number;
        message: string;
    } | {
        total: number;
        count: number;
        message: string;
    }>;
    getSuggestions(userId: string): Promise<{
        data: {
            text: string;
            command: string;
        }[];
    }>;
    uploadDocument(userId: string, file: Express.Multer.File, dto: ProcessDocumentDto): Promise<{
        success: boolean;
        extractedData: Record<string, any>;
        draftTransaction: {
            amount: any;
            description: any;
            merchantName: any;
            date: any;
            categoryId: any;
            accountId: string;
            type: import("../../database/entities").TransactionType;
            scope: import("../transactions/dto/transaction.dto").TransactionScope;
            paymentMode: import("../transactions/dto/transaction.dto").PaymentMode;
            documentSummary: {
                merchantName: any;
                invoiceNumber: any;
                documentDate: any;
                subtotal: any;
                tax: any;
                tip: any;
                discount: any;
                total: any;
                currency: any;
                paymentMode: any;
                lineItems: any;
                provider: any;
                confidence: any;
                requestId: any;
                responseId: any;
            };
        };
        requestId: string;
        responseId: string;
        provider: import("../../database/entities").DocumentProcessingProvider;
        confidence: number;
        fileInfo: {
            fileName: string;
            filePath: string;
            mimeType: string;
            size: number;
            storageKey: string;
            url: string;
        };
        conversationId: string;
    }>;
    confirmDocument(userId: string, dto: ConfirmProcessedDocumentDto): Promise<{
        success: boolean;
        transaction: {
            direction: import("../../database/entities").TransactionType;
            scope: import("../transactions/dto/transaction.dto").TransactionScope;
            status: import("../transactions/dto/transaction.dto").TransactionStatus;
            paymentMode: string;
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
            documentSummary: Record<string, any> | import("../../database/entities").DocumentProcessingResponse;
            collaboration: {
                contextType: "family" | "group" | "lend" | "borrow" | import("../transactions/dto/transaction.dto").TransactionScope.SHARED | import("../transactions/dto/transaction.dto").TransactionScope.GROUP | import("../transactions/dto/transaction.dto").TransactionScope.FAMILY | import("../transactions/dto/transaction.dto").TransactionScope.LEND | import("../transactions/dto/transaction.dto").TransactionScope.BORROW | "shared";
                contextId: string;
                payerParticipantId: string;
                splitMethod: "equal" | "exact" | "percentage" | "shares";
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
            attachments: any[];
            attachmentCount: number;
            activity: {
                id: string;
                action: import("../../database/entities").AuditAction;
                actorUserId: string;
                description: any;
                createdAt: string;
                changes: {
                    oldValues: Record<string, unknown>;
                    newValues: Record<string, unknown>;
                };
            }[];
            userId: string;
            user: import("../../database/entities").User;
            accountId: string;
            account: import("../../database/entities").Account;
            categoryId: string | null;
            category: import("../../database/entities").Category | null;
            description: string;
            amount: number;
            type: import("../../database/entities").TransactionType;
            date: Date;
            currency: string;
            sourceKind: import("../../database/entities").TransactionSource;
            sourceRef: string | null;
            notes: string | null;
            location: string | null;
            referenceNumber: string | null;
            aiDisplayName: string | null;
            aiIconKey: string | null;
            transferToAccountId: string | null;
            transferToAccount: import("../../database/entities").Account | null;
            transferPairId: string | null;
            transferPair: import("../../database/entities").Transaction | null;
            mergedIntoId: string | null;
            mergedInto: import("../../database/entities").Transaction | null;
            mergedAt: Date | null;
            duplicateExclusionIds: string[];
            documentRequestId: string | null;
            documentRequest: import("../../database/entities").DocumentProcessingRequest | null;
            recurrenceRuleId: string | null;
            recurrenceRule: import("../../database/entities").RecurrenceRule | null;
            ledgerEntryId: string | null;
            ledgerEntry: import("../../database/entities").LedgerEntry | null;
            metadata: Record<string, unknown> | null;
            createdByUserId: string;
            createdByUser: import("../../database/entities").User;
            updatedByUserId: string | null;
            updatedByUser: import("../../database/entities").User | null;
            lineItems: import("../../database/entities").TransactionLineItem[];
            tagLinks: import("../../database/entities").TransactionTag[];
            version: number;
            deletedAt: Date | null;
            id: string;
            createdAt: Date;
            updatedAt: Date;
        };
        expenses: import("../../database/entities").TransactionLineItem[];
        requestId: string;
        responseId: string;
        idempotent: boolean;
        transactionCard: {
            kind: string;
            transactionId: any;
            title: any;
            subtitle: any;
            amount: any;
            currency: any;
            status: any;
            scope: any;
            participantsSummary: any;
            deepLink: string;
        };
        message: string;
    }>;
}
