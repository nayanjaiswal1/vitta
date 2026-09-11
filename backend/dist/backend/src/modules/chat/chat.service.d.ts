import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';
import { Transaction, Category, Account, TransactionType, TransactionSource, ChatConversation, ChatMessage, ChatMessageRole } from '@database/entities';
import { SendMessageDto, ProcessCommandDto, ProcessDocumentDto, ConfirmProcessedDocumentDto, CreateConversationDto, UpdateConversationDto, GetConversationsDto, GetMessagesDto } from './dto/chat.dto';
import { DocumentProcessingService } from '../document-processing/document-processing.service';
import { DocumentProcessingProvider } from '@database/entities';
import { NlpParserService } from '../nlp/nlp-parser.service';
import { IntentClassifierService } from '../nlp/intent-classifier.service';
import { EntityLinkerService } from '../nlp/entity-linker.service';
import { MessageIntent } from '../nlp/dto/parsed-message.dto';
import { TransactionsService } from '../transactions/transactions.service';
import { PaymentMode, TransactionScope, TransactionStatus } from '../transactions/dto/transaction.dto';
import { StorageService } from '@common/storage/storage.service';
import { TransactionDocumentIngestionService } from '../transactions/transaction-document-ingestion.service';
import { Citation } from './utils/citation-builder';
export interface ChatMessageDto {
    role: 'system' | 'user' | 'assistant';
    content: string;
}
interface ConversationContext {
    messages: ChatMessageDto[];
    userId: string;
    metadata?: Record<string, any>;
}
export declare class ChatService {
    private transactionRepository;
    private categoryRepository;
    private accountRepository;
    private conversationRepository;
    private messageRepository;
    private configService;
    private documentProcessingService;
    private transactionsService;
    private transactionDocumentIngestionService;
    private nlpParser;
    private intentClassifier;
    private entityLinker;
    private storageService;
    private openai;
    private conversations;
    constructor(transactionRepository: Repository<Transaction>, categoryRepository: Repository<Category>, accountRepository: Repository<Account>, conversationRepository: Repository<ChatConversation>, messageRepository: Repository<ChatMessage>, configService: ConfigService, documentProcessingService: DocumentProcessingService, transactionsService: TransactionsService, transactionDocumentIngestionService: TransactionDocumentIngestionService, nlpParser: NlpParserService, intentClassifier: IntentClassifierService, entityLinker: EntityLinkerService, storageService: StorageService);
    sendMessage(userId: string, sendDto: SendMessageDto): Promise<{
        conversationId: string;
        message: string;
        intent: MessageIntent;
        parsedData: {
            amount: number;
            description: string;
            mentions: string[];
            hashtags: string[];
            linkedEntities: import("../nlp/dto/parsed-message.dto").LinkedEntityDto[];
        };
        action: MessageIntent;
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
        messages: ChatMessageDto[];
    }>;
    clearConversation(userId: string, conversationId: string): Promise<{
        message: string;
    }>;
    processCommand(userId: string, commandDto: ProcessCommandDto): Promise<{
        success: boolean;
        transaction: Transaction;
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
    getSuggestions(_userId: string): Promise<{
        data: {
            text: string;
            command: string;
        }[];
    }>;
    processDocument(userId: string, file: Express.Multer.File, dto: ProcessDocumentDto): Promise<{
        success: boolean;
        extractedData: Record<string, any>;
        draftTransaction: {
            amount: any;
            description: any;
            merchantName: any;
            date: any;
            categoryId: any;
            accountId: string;
            type: TransactionType;
            scope: TransactionScope;
            paymentMode: PaymentMode;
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
        provider: DocumentProcessingProvider;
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
    private processImageDocument;
    private processPDFDocument;
    private executeCreateTransaction;
    confirmDocumentTransaction(userId: string, dto: ConfirmProcessedDocumentDto): Promise<{
        success: boolean;
        transaction: {
            direction: TransactionType;
            scope: TransactionScope;
            status: TransactionStatus;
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
            documentSummary: Record<string, any> | import("@database/entities").DocumentProcessingResponse;
            collaboration: {
                contextType: "family" | "group" | "lend" | "borrow" | TransactionScope.SHARED | TransactionScope.GROUP | TransactionScope.FAMILY | TransactionScope.LEND | TransactionScope.BORROW | "shared";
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
            category: Category | null;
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
        };
        expenses: import("@database/entities").TransactionLineItem[];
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
    private getAccountBalance;
    private getSpending;
    private checkOpenAIAvailability;
    private handleCreateTransaction;
    private handleQuery;
    private handleAnalysis;
    private handleGroupOperation;
    private getHelpMessage;
    private generateTransactionConfirmation;
    private buildDraftTransaction;
    private getMissingFields;
    private buildFollowUpQuestion;
    private deriveScopeFromIntent;
    private buildCollaborationMetadata;
    private buildTransactionCard;
    private createDraftFromDocument;
    findRelevantTransactions(userId: string, query: string, limit?: number): Promise<{
        transactions: Transaction[];
        citations: Citation[];
    }>;
    private extractAmountRange;
    private extractCategoryFromQuery;
    private extractDateRange;
    parseActionCommand(query: string): {
        action: 'create_transaction' | null;
        data: {
            amount?: number;
            description?: string;
            category?: string;
        };
    };
    createStreamingResponseWithCitations(userId: string, conversationId: string, query: string, context: ConversationContext, res: Response): Promise<void>;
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
    getMessages(userId: string, conversationId: string, dto: GetMessagesDto): Promise<{
        data: {
            id: string;
            role: ChatMessageRole;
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
    private saveMessage;
    private generateConversationTitle;
}
export {};
