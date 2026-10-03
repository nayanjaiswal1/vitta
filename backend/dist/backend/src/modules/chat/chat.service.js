"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const common_1 = require("@nestjs/common");
const date_window_1 = require("../transactions/date-window");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const openai_1 = require("openai");
const entities_1 = require("../../database/entities");
const nlp_parser_service_1 = require("../nlp/nlp-parser.service");
const intent_classifier_service_1 = require("../nlp/intent-classifier.service");
const entity_linker_service_1 = require("../nlp/entity-linker.service");
const parsed_message_dto_1 = require("../nlp/dto/parsed-message.dto");
const transactions_service_1 = require("../transactions/transactions.service");
const transaction_dto_1 = require("../transactions/dto/transaction.dto");
let ChatService = class ChatService {
    constructor(transactionRepository, accountRepository, conversationRepository, messageRepository, configService, transactionsService, nlpParser, intentClassifier, entityLinker) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.configService = configService;
        this.transactionsService = transactionsService;
        this.nlpParser = nlpParser;
        this.intentClassifier = intentClassifier;
        this.entityLinker = entityLinker;
        this.conversations = new Map();
        const apiKey = this.configService.get('OPENAI_API_KEY');
        if (apiKey) {
            this.openai = new openai_1.OpenAI({ apiKey });
        }
    }
    async sendMessage(userId, sendDto) {
        let conversationId = sendDto.conversationId;
        let conversation = null;
        if (conversationId) {
            conversation = await this.conversationRepository.findOne({
                where: { id: conversationId, userId },
            });
            if (!conversation) {
                throw new common_1.NotFoundException('Conversation not found');
            }
        }
        else {
            const newConv = await this.createConversation(userId, {
                title: await this.generateConversationTitle(sendDto.message),
            });
            conversationId = newConv.id;
            conversation = await this.conversationRepository.findOne({
                where: { id: conversationId },
            });
        }
        let context = this.conversations.get(conversationId);
        if (!context) {
            const messages = await this.messageRepository.find({
                where: { conversationId },
                order: { createdAt: 'ASC' },
            });
            context = {
                userId,
                messages: messages.map((msg) => ({
                    role: msg.role,
                    content: msg.content,
                })),
                metadata: conversation?.contextSnapshot || sendDto.context || {},
            };
            this.conversations.set(conversationId, context);
        }
        try {
            await this.saveMessage(conversationId, entities_1.ChatMessageRole.USER, sendDto.message);
            const parsed = await this.nlpParser.parseMessage(sendDto.message, userId);
            if (parsed.confidence < 0.7) {
                const classified = this.intentClassifier.classify(sendDto.message, parsed);
                parsed.intent = classified.intent;
                parsed.confidence = Math.max(parsed.confidence, classified.confidence);
            }
            const enriched = await this.entityLinker.linkEntities(parsed, userId, context.metadata);
            let actionResult = null;
            let aiResponse = '';
            switch (enriched.intent) {
                case parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION:
                    actionResult = await this.handleCreateTransaction(userId, enriched, context.metadata);
                    aiResponse = this.generateTransactionConfirmation(enriched, actionResult);
                    break;
                case parsed_message_dto_1.MessageIntent.QUERY:
                    actionResult = await this.handleQuery(userId, enriched);
                    aiResponse = actionResult.message || 'Here are the results';
                    break;
                case parsed_message_dto_1.MessageIntent.ANALYSIS:
                    actionResult = await this.handleAnalysis(userId, enriched);
                    aiResponse = actionResult.message || 'Here is the analysis';
                    break;
                case parsed_message_dto_1.MessageIntent.GROUP_OPERATION:
                    actionResult = await this.handleGroupOperation(userId, enriched);
                    aiResponse = actionResult.message || 'LedgerGroup operation completed';
                    break;
                case parsed_message_dto_1.MessageIntent.HELP:
                    aiResponse = this.getHelpMessage();
                    break;
                default:
                    if (this.openai) {
                        context.messages.push({ role: 'user', content: sendDto.message });
                        const completion = await this.openai.chat.completions.create({
                            model: 'gpt-3.5-turbo',
                            messages: context.messages,
                            temperature: 0.7,
                            max_tokens: 500,
                        });
                        aiResponse = completion.choices[0]?.message?.content?.trim() || '';
                        context.messages.push({ role: 'assistant', content: aiResponse });
                    }
                    else {
                        aiResponse =
                            "I'm not sure how to help with that. Try asking me to add an expense, show transactions, or analyze spending.";
                    }
            }
            await this.saveMessage(conversationId, entities_1.ChatMessageRole.ASSISTANT, aiResponse, {
                intent: enriched.intent,
                confidence: enriched.confidence,
                parsedData: {
                    amount: enriched.amount,
                    description: enriched.description,
                    mentions: enriched.mentions,
                    hashtags: enriched.hashtags,
                    linkedEntities: enriched.linkedEntities,
                },
                actionResult,
            });
            context.metadata = {
                ...(await this.entityLinker.updateContext(enriched, context.metadata)),
                draftTransaction: actionResult?.draftTransaction || context.metadata?.draftTransaction,
                missingFields: actionResult?.missingFields || [],
                createdTransactionIds: actionResult?.transaction?.id
                    ? [
                        ...new Set([
                            ...(context.metadata?.createdTransactionIds || []),
                            actionResult.transaction.id,
                        ]),
                    ]
                    : context.metadata?.createdTransactionIds || [],
            };
            if (conversation) {
                await this.conversationRepository.update({ id: conversationId }, { contextSnapshot: context.metadata });
            }
            const suggestions = this.intentClassifier.suggestNextActions(enriched.intent, enriched);
            return {
                conversationId,
                message: aiResponse,
                intent: enriched.intent,
                parsedData: {
                    amount: enriched.amount,
                    description: enriched.description,
                    mentions: enriched.mentions,
                    hashtags: enriched.hashtags,
                    linkedEntities: enriched.linkedEntities,
                },
                action: enriched.intent,
                actionResult,
                suggestions,
                confidence: enriched.confidence,
                timestamp: new Date().toISOString(),
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Chat failed: ' + error.message);
        }
    }
    async getConversationHistory(userId, conversationId) {
        const context = this.conversations.get(conversationId);
        if (!context || context.userId !== userId) {
            return { messages: [] };
        }
        return {
            conversationId,
            messages: context.messages.filter((m) => m.role !== 'system'),
        };
    }
    async clearConversation(userId, conversationId) {
        const context = this.conversations.get(conversationId);
        if (context && context.userId === userId) {
            this.conversations.delete(conversationId);
        }
        return { message: 'Conversation cleared' };
    }
    async processCommand(userId, commandDto) {
        const { command, params } = commandDto;
        switch (command.toLowerCase()) {
            case 'create_transaction':
            case 'add_transaction':
                return this.executeCreateTransaction(userId, params);
            case 'get_balance':
                return this.getAccountBalance(userId, params.accountId);
            case 'get_spending':
                return this.getSpending(userId, params);
            default:
                throw new common_1.BadRequestException('Unknown command: ' + command);
        }
    }
    async getSuggestions(_userId) {
        return {
            data: [
                { text: 'Add an expense', command: 'Add 10 expense for coffee' },
                { text: 'Add income', command: 'Add 500 income from freelance' },
                { text: 'Check my balance', command: 'What is my total balance?' },
                { text: 'Spending this month', command: 'How much did I spend this month?' },
                { text: 'Budget status', command: 'Show my budget status' },
            ],
        };
    }
    async executeCreateTransaction(userId, data) {
        try {
            const saved = (await this.transactionsService.create(userId, {
                ...data,
                date: new Date(data.date || new Date().toISOString().split('T')[0]),
                source: entities_1.TransactionSource.MANUAL,
            }));
            return {
                success: true,
                transaction: saved,
                message: `Transaction created: ${saved.description} - $${saved.amount}`,
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
                message: 'Failed to create transaction. Please provide more details.',
            };
        }
    }
    async getAccountBalance(userId, accountId) {
        const transactions = await this.transactionRepository.find({
            where: accountId ? { userId, accountId } : { userId },
            select: ['amount', 'type'],
        });
        const balance = transactions.reduce((sum, t) => {
            return t.type === entities_1.TransactionType.INCOME ? sum + Number(t.amount) : sum - Number(t.amount);
        }, 0);
        return {
            balance: Number(balance.toFixed(2)),
            message: `Your balance is $${balance.toFixed(2)}`,
        };
    }
    async getSpending(userId, params) {
        const startDate = params.startDate || new Date();
        if (!params.startDate) {
            startDate.setMonth(startDate.getMonth() - 1);
        }
        const endDate = params.endDate || new Date();
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where: {
                userId,
                type: entities_1.TransactionType.EXPENSE,
                date: (0, typeorm_2.Between)(startDate, endDate),
            },
        });
        const total = transactions.reduce((sum, t) => sum + Number(t.amount), 0);
        return {
            total: Number(total.toFixed(2)),
            count: transactions.length,
            message: `You spent $${total.toFixed(2)} (${transactions.length} transactions)`,
        };
    }
    checkOpenAIAvailability() {
        if (!this.openai) {
            throw new common_1.BadRequestException('Chat features require OpenAI API key to be configured.');
        }
    }
    async handleCreateTransaction(userId, enriched, conversationMetadata) {
        const baseDraft = (conversationMetadata?.draftTransaction || {});
        const draftTransaction = await this.buildDraftTransaction(userId, {
            ...baseDraft,
            amount: enriched.amount ?? baseDraft.amount,
            description: enriched.description || baseDraft.description || 'Transaction',
            type: enriched.transactionType || baseDraft.type || entities_1.TransactionType.EXPENSE,
            date: enriched.date || baseDraft.date || new Date().toISOString().split('T')[0],
            accountId: enriched.accountId || baseDraft.accountId,
            categoryId: enriched.categoryId || baseDraft.categoryId,
            mentions: enriched.mentions || baseDraft.mentions || [],
            participantIds: enriched.participantIds || baseDraft.participantIds || [],
            scope: baseDraft.scope || this.deriveScopeFromIntent(enriched),
            notes: baseDraft.notes || null,
        });
        const missingFields = this.getMissingFields(draftTransaction);
        const shouldSavePending = !!draftTransaction.amount && !!draftTransaction.accountId && missingFields.length > 0;
        if (missingFields.length > 0 && !shouldSavePending) {
            return {
                success: false,
                needsMoreInfo: true,
                missingFields,
                draftTransaction,
                message: this.buildFollowUpQuestion(missingFields),
            };
        }
        try {
            const transactionInput = {
                type: draftTransaction.type,
                amount: draftTransaction.amount,
                description: draftTransaction.description,
                date: new Date(draftTransaction.date),
                accountId: draftTransaction.accountId,
                categoryId: draftTransaction.categoryId,
                notes: draftTransaction.notes || undefined,
                source: entities_1.TransactionSource.MANUAL,
                scope: draftTransaction.scope,
                status: shouldSavePending ? transaction_dto_1.TransactionStatus.PENDING_REVIEW : transaction_dto_1.TransactionStatus.CONFIRMED,
                reviewRequired: shouldSavePending,
                reviewNotes: shouldSavePending ? `Missing fields: ${missingFields.join(', ')}` : undefined,
                metadata: {
                    collaboration: this.buildCollaborationMetadata(draftTransaction),
                    merchantName: draftTransaction.merchantName || null,
                    chatDraftSource: true,
                },
            };
            const created = await this.transactionsService.create(userId, transactionInput);
            return {
                success: true,
                transaction: created,
                draftTransaction: null,
                missingFields: [],
                needsMoreInfo: false,
                pendingReview: shouldSavePending,
                transactionCard: this.buildTransactionCard(created),
                message: shouldSavePending
                    ? 'I saved this as pending review so you can confirm the remaining fields.'
                    : 'Transaction created successfully.',
            };
        }
        catch (error) {
            return {
                success: false,
                error: error.message,
                draftTransaction,
                missingFields,
                message: 'Failed to create transaction. Please check the details.',
            };
        }
    }
    async handleQuery(userId, enriched) {
        const where = { userId };
        if (enriched.categoryId) {
            where.categoryId = enriched.categoryId;
        }
        if (enriched.accountId) {
            where.accountId = enriched.accountId;
        }
        if (enriched.dateExpression) {
            if (enriched.dateExpression === 'last month') {
                const now = new Date();
                const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
                where.date = (0, typeorm_2.Between)(startOfLastMonth, endOfLastMonth);
            }
            else if (enriched.dateExpression === 'last week') {
                const now = new Date();
                const lastWeek = new Date(now.setDate(now.getDate() - 7));
                where.date = (0, typeorm_2.Between)(lastWeek, new Date());
            }
        }
        const transactions = await (0, date_window_1.findCounted)(this.transactionRepository, {
            where,
            take: 20,
            order: { date: 'DESC' },
        });
        const total = transactions.reduce((sum, t) => {
            return t.type === entities_1.TransactionType.INCOME ? sum + Number(t.amount) : sum - Number(t.amount);
        }, 0);
        return {
            transactions,
            count: transactions.length,
            total: Number(total.toFixed(2)),
            message: `Found ${transactions.length} transactions. Total: ${enriched.currency || '₹'}${Math.abs(total).toFixed(2)}`,
        };
    }
    async handleAnalysis(_userId, _enriched) {
        return {
            message: 'Analysis feature is being enhanced. For now, you can view your dashboard for detailed analytics.',
            suggestion: 'Try asking "show my spending last month" for specific queries.',
        };
    }
    async handleGroupOperation(_userId, enriched) {
        if (!enriched.groupId) {
            return {
                message: 'Please specify a group using @GroupName',
            };
        }
        return {
            message: 'LedgerGroup operations feature is being enhanced. You can manage groups from the Groups section.',
            groupId: enriched.groupId,
        };
    }
    getHelpMessage() {
        return `I can help you with:

💰 **Add Transactions**
- "Paid 500 for groceries #Food"
- "Received 1000 salary"
- "Split 800 for dinner with @Amit equally #Food"

📊 **Query Finances**
- "How much did I spend last month?"
- "Show my food expenses"
- "What's my balance?"

📈 **Analysis**
- "Analyze my spending"
- "Show budget status"

Use @mentions for people/groups and #hashtags for tags!`;
    }
    generateTransactionConfirmation(enriched, result) {
        if (!result.success) {
            return result.message || 'Failed to create transaction.';
        }
        if (result.pendingReview) {
            return `Saved as pending review: ${result.transaction.description} for ${result.transaction.currency || enriched.currency || '$'}${result.transaction.amount}`;
        }
        const parts = [`Recorded ${enriched.currency || '$'}${enriched.amount}`];
        if (enriched.description) {
            parts.push(`for ${enriched.description}`);
        }
        if (enriched.hashtags && enriched.hashtags.length > 0) {
            parts.push(`(${enriched.hashtags.map((t) => '#' + t).join(', ')})`);
        }
        if (enriched.mentions && enriched.mentions.length > 0) {
            parts.push(`with ${enriched.mentions.map((m) => '@' + m).join(', ')}`);
        }
        return parts.join(' ');
    }
    async buildDraftTransaction(userId, draft) {
        let accountId = draft.accountId;
        if (!accountId) {
            const defaultAccount = await this.accountRepository.findOne({
                where: { userId },
                order: { createdAt: 'ASC' },
            });
            accountId = defaultAccount?.id;
        }
        return {
            ...draft,
            accountId,
            scope: draft.scope || transaction_dto_1.TransactionScope.PERSONAL,
        };
    }
    getMissingFields(draftTransaction) {
        const missingFields = [];
        if (!draftTransaction.amount)
            missingFields.push('amount');
        if (!draftTransaction.accountId)
            missingFields.push('account');
        if (!draftTransaction.scope)
            missingFields.push('scope');
        if ([transaction_dto_1.TransactionScope.SHARED, transaction_dto_1.TransactionScope.GROUP, transaction_dto_1.TransactionScope.FAMILY].includes(draftTransaction.scope) &&
            !(draftTransaction.mentions?.length || draftTransaction.participantIds?.length)) {
            missingFields.push('participants');
        }
        if ([transaction_dto_1.TransactionScope.LEND, transaction_dto_1.TransactionScope.BORROW].includes(draftTransaction.scope) &&
            !(draftTransaction.mentions?.length || draftTransaction.participantIds?.length)) {
            missingFields.push('counterparty');
        }
        return missingFields;
    }
    buildFollowUpQuestion(missingFields) {
        if (missingFields.includes('amount')) {
            return 'What amount should I record?';
        }
        if (missingFields.includes('account')) {
            return 'Which account or payment source should I use for this transaction?';
        }
        if (missingFields.includes('participants')) {
            return 'Who should be included in this shared expense?';
        }
        if (missingFields.includes('counterparty')) {
            return 'Who is the counterparty for this lend or borrow record?';
        }
        if (missingFields.includes('scope')) {
            return 'Should I save this as personal, shared, group, family, lend, or borrow?';
        }
        return `I still need ${missingFields.join(', ')} before I can confirm this transaction.`;
    }
    deriveScopeFromIntent(enriched) {
        if (String(enriched.transactionType) === 'group_expense')
            return transaction_dto_1.TransactionScope.GROUP;
        if (enriched.groupId)
            return transaction_dto_1.TransactionScope.GROUP;
        if ((enriched.mentions?.length || 0) > 0 || (enriched.participantIds?.length || 0) > 0) {
            return transaction_dto_1.TransactionScope.SHARED;
        }
        return transaction_dto_1.TransactionScope.PERSONAL;
    }
    buildCollaborationMetadata(draftTransaction) {
        if (![transaction_dto_1.TransactionScope.SHARED, transaction_dto_1.TransactionScope.GROUP, transaction_dto_1.TransactionScope.FAMILY].includes(draftTransaction.scope)) {
            return null;
        }
        const mentions = draftTransaction.mentions || [];
        return {
            contextType: draftTransaction.scope,
            splitMethod: 'equal',
            participants: mentions.map((mention, index) => ({
                id: `${draftTransaction.scope}-${index}`,
                kind: 'ad_hoc',
                displayName: mention,
            })),
        };
    }
    buildTransactionCard(transaction) {
        return {
            kind: 'transaction_card',
            transactionId: transaction.id,
            title: transaction.description,
            subtitle: transaction.category?.name || transaction.scope || 'Transaction',
            amount: transaction.amount,
            currency: transaction.currency || 'USD',
            status: transaction.status,
            scope: transaction.scope,
            participantsSummary: transaction.collaboration?.participants
                ?.map((participant) => participant.displayName)
                .join(', ') || undefined,
            deepLink: `/transactions?transactionId=${transaction.id}`,
        };
    }
    async createConversation(userId, dto) {
        const conversation = this.conversationRepository.create({
            userId,
            title: dto.title || 'New Conversation',
            contextSnapshot: dto.metadata || {},
            lastMessageAt: new Date(),
        });
        const saved = await this.conversationRepository.save(conversation);
        const systemMessage = this.messageRepository.create({
            conversationId: saved.id,
            role: entities_1.ChatMessageRole.SYSTEM,
            content: `You are a helpful financial assistant. You can help users:
1. Create transactions (e.g., "Paid ₹800 for dinner with @Amit #Food")
2. Answer questions about their finances
3. Provide financial advice
4. Analyze spending patterns

Users can use:
- @mentions to reference people or groups
- #hashtags to add tags/categories
- Natural language for amounts and dates

Respond conversationally and helpfully. If creating a transaction, confirm the details back to the user.`,
        });
        await this.messageRepository.save(systemMessage);
        return {
            id: saved.id,
            title: saved.title,
            createdAt: saved.createdAt,
            updatedAt: saved.updatedAt,
            lastMessageAt: saved.lastMessageAt,
            isArchived: saved.isArchived,
            metadata: saved.contextSnapshot,
        };
    }
    async getConversations(userId, dto) {
        const { limit = 20, offset = 0, includeArchived = false } = dto;
        const where = { userId };
        if (!includeArchived) {
            where.isArchived = false;
        }
        const [conversations, total] = await this.conversationRepository.findAndCount({
            where,
            order: { lastMessageAt: 'DESC' },
            take: limit,
            skip: offset,
        });
        return {
            data: conversations.map((conv) => ({
                id: conv.id,
                title: conv.title,
                createdAt: conv.createdAt,
                updatedAt: conv.updatedAt,
                lastMessageAt: conv.lastMessageAt,
                isArchived: conv.isArchived,
                metadata: conv.contextSnapshot,
            })),
            total,
            limit,
            offset,
        };
    }
    async getConversation(userId, conversationId) {
        const conversation = await this.conversationRepository.findOne({
            where: { id: conversationId, userId },
        });
        if (!conversation) {
            throw new common_1.NotFoundException('Conversation not found');
        }
        return {
            id: conversation.id,
            title: conversation.title,
            createdAt: conversation.createdAt,
            updatedAt: conversation.updatedAt,
            lastMessageAt: conversation.lastMessageAt,
            isArchived: conversation.isArchived,
            metadata: conversation.contextSnapshot,
        };
    }
    async updateConversation(userId, conversationId, dto) {
        const conversation = await this.conversationRepository.findOne({
            where: { id: conversationId, userId },
        });
        if (!conversation) {
            throw new common_1.NotFoundException('Conversation not found');
        }
        if (dto.title !== undefined) {
            conversation.title = dto.title;
        }
        if (dto.isArchived !== undefined) {
            conversation.isArchived = dto.isArchived;
        }
        if (dto.metadata !== undefined) {
            conversation.contextSnapshot = {
                ...(conversation.contextSnapshot || {}),
                ...dto.metadata,
            };
        }
        const updated = await this.conversationRepository.save(conversation);
        return {
            id: updated.id,
            title: updated.title,
            createdAt: updated.createdAt,
            updatedAt: updated.updatedAt,
            lastMessageAt: updated.lastMessageAt,
            isArchived: updated.isArchived,
            metadata: updated.contextSnapshot,
        };
    }
    async deleteConversation(userId, conversationId) {
        const conversation = await this.conversationRepository.findOne({
            where: { id: conversationId, userId },
        });
        if (!conversation) {
            throw new common_1.NotFoundException('Conversation not found');
        }
        await this.conversationRepository.remove(conversation);
        return { message: 'Conversation deleted successfully' };
    }
    async getMessages(userId, conversationId, dto) {
        const { limit = 50, offset = 0 } = dto;
        const conversation = await this.conversationRepository.findOne({
            where: { id: conversationId, userId },
        });
        if (!conversation) {
            throw new common_1.NotFoundException('Conversation not found');
        }
        const [messages, total] = await this.messageRepository.findAndCount({
            where: { conversationId },
            order: { createdAt: 'ASC' },
            take: limit,
            skip: offset,
        });
        return {
            data: messages
                .filter((msg) => msg.role !== entities_1.ChatMessageRole.SYSTEM)
                .map((msg) => ({
                id: msg.id,
                role: msg.role,
                content: msg.content,
                intent: msg.metadata?.intent,
                confidence: msg.metadata?.confidence,
                parsedData: msg.metadata?.parsedData,
                actionResult: msg.metadata?.actionResult,
                metadata: msg.metadata,
                createdAt: msg.createdAt,
            })),
            total,
            limit,
            offset,
        };
    }
    async saveMessage(conversationId, role, content, options) {
        const message = this.messageRepository.create({
            conversationId,
            role,
            content,
            metadata: {
                ...(options?.intent !== undefined && { intent: options.intent }),
                ...(options?.confidence !== undefined && { confidence: options.confidence }),
                ...(options?.parsedData !== undefined && { parsedData: options.parsedData }),
                ...(options?.actionResult !== undefined && { actionResult: options.actionResult }),
                ...options?.metadata,
            },
        });
        const saved = await this.messageRepository.save(message);
        await this.conversationRepository.update({ id: conversationId }, { lastMessageAt: new Date() });
        return saved;
    }
    async generateConversationTitle(firstMessage) {
        const words = firstMessage.split(' ').slice(0, 6);
        let title = words.join(' ');
        if (firstMessage.length > 50) {
            title += '...';
        }
        title = title.charAt(0).toUpperCase() + title.slice(1);
        return title || 'New Conversation';
    }
};
exports.ChatService = ChatService;
exports.ChatService = ChatService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.ChatConversation)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.ChatMessage)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService,
        transactions_service_1.TransactionsService,
        nlp_parser_service_1.NlpParserService,
        intent_classifier_service_1.IntentClassifierService,
        entity_linker_service_1.EntityLinkerService])
], ChatService);
