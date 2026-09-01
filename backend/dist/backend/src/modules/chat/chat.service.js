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
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const config_1 = require("@nestjs/config");
const openai_1 = require("openai");
const entities_1 = require("../../database/entities");
const document_processing_service_1 = require("../document-processing/document-processing.service");
const nlp_parser_service_1 = require("../nlp/nlp-parser.service");
const intent_classifier_service_1 = require("../nlp/intent-classifier.service");
const entity_linker_service_1 = require("../nlp/entity-linker.service");
const parsed_message_dto_1 = require("../nlp/dto/parsed-message.dto");
const pdfParse = require("pdf-parse");
const transactions_service_1 = require("../transactions/transactions.service");
const transaction_dto_1 = require("../transactions/dto/transaction.dto");
const storage_service_1 = require("../../common/storage/storage.service");
const transaction_document_ingestion_service_1 = require("../transactions/transaction-document-ingestion.service");
const citation_builder_1 = require("./utils/citation-builder");
let ChatService = class ChatService {
    constructor(transactionRepository, categoryRepository, accountRepository, conversationRepository, messageRepository, configService, documentProcessingService, transactionsService, transactionDocumentIngestionService, nlpParser, intentClassifier, entityLinker, storageService) {
        this.transactionRepository = transactionRepository;
        this.categoryRepository = categoryRepository;
        this.accountRepository = accountRepository;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
        this.configService = configService;
        this.documentProcessingService = documentProcessingService;
        this.transactionsService = transactionsService;
        this.transactionDocumentIngestionService = transactionDocumentIngestionService;
        this.nlpParser = nlpParser;
        this.intentClassifier = intentClassifier;
        this.entityLinker = entityLinker;
        this.storageService = storageService;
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
    async streamMessage(userId, sendDto, res) {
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
        await this.saveMessage(conversationId, entities_1.ChatMessageRole.USER, sendDto.message);
        const query = sendDto.message.toLowerCase();
        const transactionKeywords = [
            'spent',
            'spending',
            'expense',
            'income',
            'balance',
            'transaction',
            'transactions',
            'how much',
            'total',
            'category',
            'groceries',
            'food',
            'utilities',
            'last week',
            'last month',
            'this month',
            'today',
        ];
        const needsCitations = transactionKeywords.some((keyword) => query.includes(keyword));
        context.messages.push({ role: 'user', content: sendDto.message });
        this.checkOpenAIAvailability();
        res.write(`data: ${JSON.stringify({ type: 'start', conversationId })}\n\n`);
        try {
            let stream;
            if (needsCitations) {
                await this.findRelevantTransactions(userId, sendDto.message);
                const citationBuilder = new citation_builder_1.CitationBuilder();
                const { transactions } = await this.findRelevantTransactions(userId, sendDto.message);
                citationBuilder.addSources(transactions);
                const contextText = citationBuilder.formatContext();
                const citationInstructions = citationBuilder.getCitationInstructions();
                const enhancedMessages = [
                    {
                        role: 'system',
                        content: `You are a helpful financial assistant. ${citationInstructions}`,
                    },
                    ...context.messages.slice(0, -1),
                    {
                        role: 'user',
                        content: contextText
                            ? `${sendDto.message}\n\nHere are your recent transactions:\n${contextText}\n\nPlease cite transactions using [N] notation when referencing specific transactions.`
                            : sendDto.message,
                    },
                ];
                stream = await this.openai.chat.completions.create({
                    model: 'gpt-3.5-turbo',
                    messages: enhancedMessages,
                    temperature: 0.7,
                    max_tokens: 500,
                    stream: true,
                });
            }
            else {
                stream = await this.openai.chat.completions.create({
                    model: 'gpt-3.5-turbo',
                    messages: context.messages,
                    temperature: 0.7,
                    max_tokens: 500,
                    stream: true,
                });
            }
            let fullResponse = '';
            for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content || '';
                if (content) {
                    fullResponse += content;
                    res.write(`data: ${JSON.stringify({ type: 'chunk', content })}\n\n`);
                }
            }
            await this.saveMessage(conversationId, entities_1.ChatMessageRole.ASSISTANT, fullResponse);
            context.messages.push({ role: 'assistant', content: fullResponse });
            res.write(`data: ${JSON.stringify({ type: 'done', conversationId })}\n\n`);
            res.end();
        }
        catch (error) {
            res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
            res.end();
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
    async processDocument(userId, file, dto) {
        try {
            const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'chat' });
            const storedUpload = {
                ...file,
                path: storedFile.filePath,
                filename: storedFile.fileName,
                destination: storedFile.filePath,
            };
            const provider = dto.provider
                ? dto.provider.toLowerCase()
                : undefined;
            const result = await this.documentProcessingService.processDocument({
                userId,
                file: storedUpload,
                provider,
                accountId: dto.accountId,
            });
            const extractedData = result.response.extractedData;
            const draftTransaction = await this.createDraftFromDocument(userId, dto.accountId, {
                ...extractedData,
                provider: result.response.provider,
                requestId: result.request.id,
                responseId: result.response.id,
            });
            return {
                success: true,
                extractedData,
                draftTransaction,
                requestId: result.request.id,
                responseId: result.response.id,
                provider: result.response.provider,
                confidence: result.response.confidence,
                fileInfo: {
                    fileName: file.originalname,
                    filePath: result.request.filePath,
                    mimeType: file.mimetype,
                    size: file.size,
                    storageKey: storedFile.storageKey,
                    url: storedFile.url,
                },
                conversationId: dto.conversationId,
            };
        }
        catch (error) {
            throw new common_1.BadRequestException('Failed to process document: ' + error.message);
        }
    }
    async processImageDocument(file, categories) {
        const base64Image = file.buffer.toString('base64');
        const dataUrl = `data:${file.mimetype};base64,${base64Image}`;
        const categoryList = categories.map((c) => `- ${c.name}`).join('\n');
        const prompt = `You are a financial document analyzer. Extract transaction details from this receipt/invoice image.

Available Categories:
${categoryList}

Extract and return ONLY a valid JSON object with these fields:
{
  "merchantName": "merchant or vendor name",
  "amount": total amount as number,
  "date": "YYYY-MM-DD" (if visible, otherwise null),
  "items": ["item1", "item2"] (if itemized),
  "category": "suggested category from the list above",
  "paymentMethod": "cash/card/etc" (if visible, otherwise null),
  "description": "brief description for the transaction",
  "confidence": "high/medium/low" (your confidence in the extraction)
}

If a field cannot be determined, use null. Be accurate and conservative in your extraction.`;
        try {
            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: prompt },
                            { type: 'image_url', image_url: { url: dataUrl } },
                        ],
                    },
                ],
                max_tokens: 1000,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            if (!responseText) {
                throw new Error('No response from AI');
            }
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not extract data from document');
            }
            const parsedData = JSON.parse(jsonMatch[0]);
            const matchedCategory = categories.find((c) => c.name.toLowerCase() === parsedData.category?.toLowerCase());
            return {
                ...parsedData,
                categoryId: matchedCategory?.id || null,
                categoryName: matchedCategory?.name || 'Uncategorized',
                type: parsedData.amount > 0 ? entities_1.TransactionType.EXPENSE : entities_1.TransactionType.INCOME,
            };
        }
        catch (error) {
            throw new Error('Failed to extract data from image: ' + error.message);
        }
    }
    async processPDFDocument(file, categories) {
        try {
            if (!this.openai) {
                throw new Error('OpenAI API key not configured. PDF processing requires AI.');
            }
            let pdfData;
            try {
                pdfData = await pdfParse(file.buffer);
            }
            catch (e) {
                throw new Error('Failed to parse PDF content. The file might be corrupted.');
            }
            const text = pdfData.text;
            if (!text || text.trim().length < 10) {
                throw new Error('The PDF contains insufficient text (it might be a scanned image). Please use a native PDF or an image file.');
            }
            const categoryList = categories.map((c) => `- ${c.name}`).join('\n');
            const prompt = `You are a financial document analyzer. Extract transaction details from this receipt/invoice text.

Available Categories:
${categoryList}

Extract and return ONLY a valid JSON object with these fields:
{
  "merchantName": "merchant or vendor name",
  "amount": total amount as number,
  "date": "YYYY-MM-DD" (if visible, otherwise null),
  "items": ["item1", "item2"] (if visible),
  "category": "suggested category from the list above",
  "paymentMethod": "cash/card/etc" (if visible, otherwise null),
  "description": "brief description for the transaction",
  "confidence": "high/medium/low"
}

If a field cannot be determined, use null.

Document Text:
${text.substring(0, 5000)}
`;
            const completion = await this.openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [
                    {
                        role: 'user',
                        content: prompt,
                    },
                ],
                max_tokens: 1000,
            });
            const responseText = completion.choices[0]?.message?.content?.trim();
            if (!responseText) {
                throw new Error('No response from AI');
            }
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('Could not extract JSON data from AI response');
            }
            const parsedData = JSON.parse(jsonMatch[0]);
            const matchedCategory = categories.find((c) => c.name.toLowerCase() === parsedData.category?.toLowerCase());
            return {
                ...parsedData,
                categoryId: matchedCategory?.id || null,
                categoryName: matchedCategory?.name || 'Uncategorized',
                type: parsedData.amount > 0 ? entities_1.TransactionType.EXPENSE : entities_1.TransactionType.INCOME,
            };
        }
        catch (error) {
            console.error(`PDF processing error: ${error.message}`);
            throw new common_1.BadRequestException(`PDF processing failed: ${error.message}`);
        }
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
    async confirmDocumentTransaction(userId, dto) {
        const result = await this.transactionDocumentIngestionService.confirmDocumentExpense({
            userId,
            requestId: dto.requestId,
            responseId: dto.responseId,
            accountId: dto.accountId,
            extractedData: dto.extractedData,
        });
        return {
            success: true,
            transaction: result.transaction,
            expenses: result.expenses,
            requestId: result.request.id,
            responseId: result.response.id,
            idempotent: result.idempotent,
            transactionCard: this.buildTransactionCard(result.transaction),
            message: result.idempotent
                ? 'Document was already confirmed. Returning the existing transaction.'
                : 'Document confirmed successfully.',
        };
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
        const transactions = await this.transactionRepository.find({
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
            paymentMode: baseDraft.paymentMode || null,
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
                paymentMode: draftTransaction.paymentMode || undefined,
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
        const transactions = await this.transactionRepository.find({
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
            paymentMode: draft.paymentMode || null,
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
    async createDraftFromDocument(userId, accountId, extractedData) {
        let resolvedAccountId = accountId;
        if (!resolvedAccountId) {
            const defaultAccount = await this.accountRepository.findOne({
                where: { userId },
                order: { createdAt: 'ASC' },
            });
            resolvedAccountId = defaultAccount?.id;
        }
        return {
            amount: extractedData.total || extractedData.amount || null,
            description: extractedData.description ||
                extractedData.merchantName ||
                extractedData.vendorName ||
                'Receipt',
            merchantName: extractedData.merchantName || extractedData.vendorName || null,
            date: extractedData.date || new Date().toISOString().split('T')[0],
            categoryId: extractedData.categoryId || null,
            accountId: resolvedAccountId || null,
            type: extractedData.type === 'income' ? entities_1.TransactionType.INCOME : entities_1.TransactionType.EXPENSE,
            scope: transaction_dto_1.TransactionScope.PERSONAL,
            paymentMode: extractedData.paymentMethod || null,
            documentSummary: {
                merchantName: extractedData.merchantName || extractedData.vendorName || null,
                invoiceNumber: extractedData.invoiceNumber || extractedData.receiptNumber || null,
                documentDate: extractedData.date || null,
                subtotal: extractedData.subtotal || null,
                tax: extractedData.tax || null,
                tip: extractedData.tip || null,
                discount: extractedData.discount || null,
                total: extractedData.total || extractedData.amount || null,
                currency: extractedData.currency || null,
                paymentMode: extractedData.paymentMethod || null,
                lineItems: extractedData.items || [],
                provider: extractedData.provider || null,
                confidence: extractedData.confidence || null,
                requestId: extractedData.requestId || null,
                responseId: extractedData.responseId || null,
            },
        };
    }
    async findRelevantTransactions(userId, query, limit = 50) {
        const where = { userId };
        const amountRange = this.extractAmountRange(query);
        if (amountRange) {
            where.amount = (0, typeorm_2.Between)(amountRange.min, amountRange.max);
        }
        const categoryName = this.extractCategoryFromQuery(query);
        if (categoryName) {
            const category = await this.categoryRepository.findOne({
                where: { userId, name: (0, typeorm_2.ILike)(`%${categoryName}%`) },
            });
            if (category) {
                where.categoryId = category.id;
            }
        }
        const dateRange = this.extractDateRange(query);
        if (dateRange) {
            where.date = (0, typeorm_2.Between)(dateRange.start, dateRange.end);
        }
        const transactions = await this.transactionRepository.find({
            where,
            relations: ['category'],
            order: { date: 'DESC' },
            take: limit,
        });
        const citationBuilder = new citation_builder_1.CitationBuilder();
        citationBuilder.addSources(transactions);
        const citations = citationBuilder.getCitations();
        return { transactions, citations };
    }
    extractAmountRange(query) {
        const lowerQuery = query.toLowerCase();
        const betweenMatch = lowerQuery.match(/between\s*(\d+)\s*(?:and|&)\s*(\d+)/);
        if (betweenMatch) {
            return {
                min: Number(betweenMatch[1]),
                max: Number(betweenMatch[2]),
            };
        }
        const underMatch = lowerQuery.match(/(?:under|less than|below)\s*(\d+)/);
        if (underMatch) {
            return { min: 0, max: Number(underMatch[1]) };
        }
        const overMatch = lowerQuery.match(/(?:over|more than|above)\s*(\d+)/);
        if (overMatch) {
            return { min: Number(overMatch[1]), max: 999999 };
        }
        const exactMatch = query.match(/\$?(\d+)/);
        if (exactMatch) {
            const amount = Number(exactMatch[1]);
            if (lowerQuery.includes('spent') || lowerQuery.includes('spent')) {
                return { min: amount * 0.9, max: amount * 1.1 };
            }
        }
        return null;
    }
    extractCategoryFromQuery(query) {
        const categories = [
            'groceries',
            'food',
            'dining',
            'restaurant',
            'utilities',
            'electricity',
            'water',
            'gas',
            'transport',
            'transportation',
            'travel',
            'entertainment',
            'shopping',
            'clothing',
            'health',
            'medical',
            'education',
            'salary',
            'income',
        ];
        const lowerQuery = query.toLowerCase();
        for (const category of categories) {
            if (lowerQuery.includes(category)) {
                return category;
            }
        }
        return null;
    }
    extractDateRange(query) {
        const lowerQuery = query.toLowerCase();
        const now = new Date();
        if (lowerQuery.includes('today')) {
            const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
            return { start, end };
        }
        if (lowerQuery.includes('yesterday')) {
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            const start = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
            const end = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate(), 23, 59, 59);
            return { start, end };
        }
        if (lowerQuery.includes('last week')) {
            const start = new Date(now);
            start.setDate(start.getDate() - 7);
            return { start, end: now };
        }
        if (lowerQuery.includes('last month')) {
            const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const end = new Date(now.getFullYear(), now.getMonth(), 0);
            return { start, end };
        }
        if (lowerQuery.includes('this month')) {
            const start = new Date(now.getFullYear(), now.getMonth(), 1);
            return { start, end: now };
        }
        return null;
    }
    parseActionCommand(query) {
        const lowerQuery = query.toLowerCase();
        const addTransactionPattern = /add\s+\$?(\d+)(?:\s+(?:for|to))?\s*(.+)/i;
        const match = lowerQuery.match(addTransactionPattern);
        if (match) {
            return {
                action: 'create_transaction',
                data: {
                    amount: Number(match[1]),
                    description: match[2].trim(),
                },
            };
        }
        const spentPattern = /(?:paid|spent)\s+\$?(\d+)(?:\s+(?:on|for))?\s*(.+)/i;
        const spentMatch = lowerQuery.match(spentPattern);
        if (spentMatch) {
            return {
                action: 'create_transaction',
                data: {
                    amount: Number(spentMatch[1]),
                    description: spentMatch[2].trim(),
                },
            };
        }
        const incomePattern = /(?:received|income|got)\s+\$?(\d+)(?:\s+(?:from))?\s*(.+)/i;
        const incomeMatch = lowerQuery.match(incomePattern);
        if (incomeMatch) {
            return {
                action: 'create_transaction',
                data: {
                    amount: Number(incomeMatch[1]),
                    description: incomeMatch[2].trim(),
                },
            };
        }
        return { action: null, data: {} };
    }
    async createStreamingResponseWithCitations(userId, conversationId, query, context, res) {
        this.checkOpenAIAvailability();
        const { transactions, citations } = await this.findRelevantTransactions(userId, query);
        const citationBuilder = new citation_builder_1.CitationBuilder();
        citationBuilder.addSources(transactions);
        const contextText = citationBuilder.formatContext();
        const citationInstructions = citationBuilder.getCitationInstructions();
        const systemPrompt = context.messages.length > 0
            ? context.messages[0].content
            : 'You are a helpful financial assistant.';
        const enhancedMessages = [
            { role: 'system', content: `${systemPrompt}\n\n${citationInstructions}` },
            ...context.messages.slice(1),
            {
                role: 'user',
                content: contextText
                    ? `${query}\n\nHere are your recent transactions:\n${contextText}\n\nPlease cite transactions using [N] notation when referencing specific transactions.`
                    : query,
            },
        ];
        res.write(`data: ${JSON.stringify({ type: 'start', citations: citations })}\n\n`);
        try {
            const stream = await this.openai.chat.completions.create({
                model: 'gpt-3.5-turbo',
                messages: enhancedMessages,
                temperature: 0.7,
                max_tokens: 500,
                stream: true,
            });
            let fullResponse = '';
            for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content || '';
                if (content) {
                    fullResponse += content;
                    res.write(`data: ${JSON.stringify({ type: 'chunk', content })}\n\n`);
                }
            }
            await this.saveMessage(conversationId, entities_1.ChatMessageRole.ASSISTANT, fullResponse, {
                metadata: { citations },
            });
            res.write(`data: ${JSON.stringify({ type: 'done', citations })}\n\n`);
            res.end();
        }
        catch (error) {
            res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
            res.end();
        }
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
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Category)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.ChatConversation)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.ChatMessage)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        config_1.ConfigService,
        document_processing_service_1.DocumentProcessingService,
        transactions_service_1.TransactionsService,
        transaction_document_ingestion_service_1.TransactionDocumentIngestionService,
        nlp_parser_service_1.NlpParserService,
        intent_classifier_service_1.IntentClassifierService,
        entity_linker_service_1.EntityLinkerService,
        storage_service_1.StorageService])
], ChatService);
//# sourceMappingURL=chat.service.js.map