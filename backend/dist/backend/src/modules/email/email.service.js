"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var EmailService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const entities_1 = require("../../database/entities");
const gmail_oauth_service_1 = require("./gmail-oauth.service");
const email_parser_service_1 = require("./email-parser.service");
const email_categorization_service_1 = require("./email-categorization.service");
const ai_provider_service_1 = require("../ai/ai-provider.service");
const mail_service_1 = require("../mail/mail.service");
const bank_statement_parser_service_1 = require("../import/bank-statement-parser.service");
const date_window_1 = require("../transactions/date-window");
const fs = __importStar(require("fs/promises"));
const os = __importStar(require("os"));
const path = __importStar(require("path"));
let EmailService = EmailService_1 = class EmailService {
    constructor(emailConnectionRepository, transactionRepository, accountRepository, emailMessageRepository, userRepository, gmailOAuthService, emailParserService, emailCategorizationService, aiProviderService, mailService, bankStatementParserService) {
        this.emailConnectionRepository = emailConnectionRepository;
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
        this.emailMessageRepository = emailMessageRepository;
        this.userRepository = userRepository;
        this.gmailOAuthService = gmailOAuthService;
        this.emailParserService = emailParserService;
        this.emailCategorizationService = emailCategorizationService;
        this.aiProviderService = aiProviderService;
        this.mailService = mailService;
        this.bankStatementParserService = bankStatementParserService;
        this.logger = new common_1.Logger(EmailService_1.name);
    }
    async send(options) {
        try {
            await this.mailService.sendMail({
                to: options.to,
                subject: options.subject,
                html: options.html,
                text: options.text,
            });
            this.logger.log(`Email sent successfully to ${options.to} with subject: ${options.subject}`);
        }
        catch (error) {
            this.logger.error(`Failed to send email to ${options.to}: ${error.message}`);
            throw error;
        }
    }
    getGmailAuthUrl() {
        return {
            authUrl: this.gmailOAuthService.getAuthUrl(),
        };
    }
    async connectEmail(userId, connectDto) {
        const existing = await this.emailConnectionRepository.findOne({
            where: { userId, email: connectDto.email },
        });
        if (existing) {
            throw new common_1.BadRequestException('Email connection already exists');
        }
        let connection;
        if (connectDto.provider === entities_1.EmailProvider.GMAIL && connectDto.accessToken) {
            connection = this.emailConnectionRepository.create({
                userId,
                provider: connectDto.provider,
                email: connectDto.email,
                accessToken: connectDto.accessToken,
                refreshToken: connectDto.refreshToken,
                tokenExpiresAt: connectDto.tokenExpiresAt,
                status: entities_1.EmailConnectionStatus.CONNECTED,
                preferences: {
                    syncIntervalMinutes: 60,
                    parseTransactions: true,
                    parseOrders: true,
                },
            });
        }
        else {
            throw new common_1.BadRequestException('Only Gmail OAuth is supported currently');
        }
        return this.emailConnectionRepository.save(connection);
    }
    async handleOAuthCallback(userId, code) {
        try {
            const tokens = await this.gmailOAuthService.getTokensFromCode(code);
            let connection = await this.emailConnectionRepository.findOne({
                where: { userId, email: tokens.email },
            });
            if (connection) {
                connection.accessToken = tokens.accessToken;
                connection.refreshToken = tokens.refreshToken;
                connection.tokenExpiresAt = tokens.expiresAt;
                connection.status = entities_1.EmailConnectionStatus.CONNECTED;
                connection.status = entities_1.EmailConnectionStatus.CONNECTED;
            }
            else {
                connection = this.emailConnectionRepository.create({
                    userId,
                    provider: entities_1.EmailProvider.GMAIL,
                    email: tokens.email,
                    accessToken: tokens.accessToken,
                    refreshToken: tokens.refreshToken,
                    tokenExpiresAt: tokens.expiresAt,
                    status: entities_1.EmailConnectionStatus.CONNECTED,
                    preferences: {
                        syncIntervalMinutes: 60,
                        parseTransactions: true,
                        parseOrders: true,
                    },
                });
            }
            return this.emailConnectionRepository.save(connection);
        }
        catch (error) {
            this.logger.error('OAuth callback failed', error);
            throw new common_1.BadRequestException('Failed to connect Gmail account');
        }
    }
    async disconnectEmail(userId, connectionId) {
        const connection = await this.findConnection(userId, connectionId);
        connection.status = entities_1.EmailConnectionStatus.DISCONNECTED;
        return this.emailConnectionRepository.save(connection);
    }
    async getConnections(userId) {
        return this.emailConnectionRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }
    async syncEmails(userId, syncDto) {
        if (!syncDto.connectionId) {
            const result = await this.syncAllConnections(userId);
            return {
                success: result.success,
                emailsProcessed: result.totalEmailsProcessed,
                transactionsSaved: result.totalTransactionsSaved,
                message: result.message,
                connectionsProcessed: result.connectionsProcessed,
                results: result.results,
            };
        }
        const connection = await this.findConnection(userId, syncDto.connectionId);
        if (connection.status !== entities_1.EmailConnectionStatus.CONNECTED) {
            throw new common_1.BadRequestException('Email connection is not active');
        }
        if (connection.provider !== entities_1.EmailProvider.GMAIL) {
            throw new common_1.BadRequestException('Only Gmail is supported currently');
        }
        try {
            connection.status = entities_1.EmailConnectionStatus.SYNCING;
            await this.emailConnectionRepository.save(connection);
            const accessToken = await this.ensureValidToken(connection);
            let emailData;
            if (connection.lastSyncHistoryId) {
                emailData = await this.gmailOAuthService.fetchEmailsSinceHistory(accessToken, connection.lastSyncHistoryId);
            }
            else {
                const batchSize = parseInt(process.env.EMAIL_SYNC_BATCH_SIZE || '50', 10);
                const maxPages = parseInt(process.env.EMAIL_SYNC_MAX_PAGES || '10', 10);
                const query = this.buildGmailQuery(connection.preferences);
                emailData = await this.gmailOAuthService.fetchEmails(accessToken, {
                    maxResults: batchSize,
                    query,
                });
                let pageCount = 1;
                let allMessages = emailData.messages || [];
                let nextPageToken = emailData.nextPageToken;
                while (nextPageToken && pageCount < maxPages) {
                    const nextPage = await this.gmailOAuthService.fetchEmails(accessToken, {
                        maxResults: batchSize,
                        query,
                        pageToken: nextPageToken,
                    });
                    allMessages = allMessages.concat(nextPage.messages || []);
                    nextPageToken = nextPage.nextPageToken;
                    pageCount++;
                    this.logger.debug(`Fetched page ${pageCount}/${maxPages} for connection ${connection.id}`);
                }
                emailData = {
                    messages: allMessages,
                    historyId: emailData.historyId,
                };
                this.logger.log(`Fetched ${allMessages.length} total messages across ${pageCount} pages for ${connection.email}`);
            }
            const { messages, historyId } = emailData;
            const extractedTransactions = [];
            const extractedOrders = [];
            const aiConfig = await this.aiProviderService.getOrCreateUserConfig(userId);
            const user = await this.userRepository.findOne({ where: { id: userId } });
            for (const message of messages) {
                const headers = this.gmailOAuthService.extractHeaders(message);
                const body = this.gmailOAuthService.extractEmailBody(message);
                const emailMessage = await this.saveEmailMessage(userId, connection.id, message, headers, body);
                try {
                    if (connection.preferences?.parseTransactions) {
                        const transactions = await this.emailParserService.parseTransactions(userId, headers.from, headers.subject, body.text, body.html);
                        extractedTransactions.push(...transactions.map((t) => ({ ...t, emailMessageId: emailMessage.id })));
                        await this.updateEmailMessageWithParsedData(emailMessage.id, { transactions }, aiConfig);
                    }
                    if (connection.preferences?.parseOrders && !headers.isBulkMail) {
                        const orders = await this.emailParserService.parseOrders(userId, headers.from, headers.subject, body.text, body.html);
                        extractedOrders.push(...orders);
                        await this.updateEmailMessageWithParsedData(emailMessage.id, { orders }, aiConfig);
                    }
                    if (connection.preferences?.parseTransactions && user) {
                        const pdfAttachments = this.gmailOAuthService.findPdfAttachments(message);
                        const looksLikeStatement = this.emailParserService.isStatementEmail(headers.subject);
                        if (pdfAttachments.length > 0 && looksLikeStatement) {
                            const statementTransactions = await this.processStatementAttachment(userId, user, accessToken, message.id, pdfAttachments[0], emailMessage.id);
                            extractedTransactions.push(...statementTransactions);
                        }
                    }
                    emailMessage.parsingStatus = entities_1.EmailParsingStatus.SUCCESS;
                    emailMessage.parsedAt = new Date();
                    await this.emailMessageRepository.save(emailMessage);
                }
                catch (error) {
                    emailMessage.parsingStatus = entities_1.EmailParsingStatus.FAILED;
                    emailMessage.parsingError = error.message;
                    emailMessage.parseAttempts += 1;
                    await this.emailMessageRepository.save(emailMessage);
                    this.logger.error(`Failed to parse email ${emailMessage.id}`, error);
                }
            }
            const savedTransactions = await this.saveExtractedTransactions(userId, extractedTransactions);
            connection.status = entities_1.EmailConnectionStatus.CONNECTED;
            connection.lastSyncAt = new Date();
            if (historyId) {
                connection.lastSyncHistoryId = historyId;
            }
            connection.metadata = {
                totalEmailsProcessed: (connection.metadata?.totalEmailsProcessed || 0) + messages.length,
                transactionsExtracted: (connection.metadata?.transactionsExtracted || 0) + extractedTransactions.length,
                ordersExtracted: (connection.metadata?.ordersExtracted || 0) + extractedOrders.length,
            };
            await this.emailConnectionRepository.save(connection);
            return {
                success: true,
                emailsProcessed: messages.length,
                transactionsExtracted: extractedTransactions.length,
                transactionsSaved: savedTransactions.length,
                ordersExtracted: extractedOrders.length,
                transactions: savedTransactions,
                orders: extractedOrders,
            };
        }
        catch (error) {
            this.logger.error('Email sync failed', error);
            connection.status = entities_1.EmailConnectionStatus.ERROR;
            connection.errorMessage = error.message;
            await this.emailConnectionRepository.save(connection);
            throw new common_1.BadRequestException('Email sync failed: ' + error.message);
        }
    }
    async syncAllConnections(userId) {
        const connections = await this.emailConnectionRepository.find({
            where: {
                userId,
                status: entities_1.EmailConnectionStatus.CONNECTED,
            },
        });
        if (connections.length === 0) {
            return {
                success: true,
                message: 'No active email connections to sync',
                connectionsProcessed: 0,
                totalEmailsProcessed: 0,
                totalTransactionsSaved: 0,
                results: [],
            };
        }
        const results = [];
        let totalEmailsProcessed = 0;
        let totalTransactionsSaved = 0;
        for (const connection of connections) {
            try {
                this.logger.log(`Syncing connection: ${connection.email}`);
                const result = await this.syncEmails(userId, { connectionId: connection.id });
                results.push({
                    connectionId: connection.id,
                    email: connection.email,
                    ...result,
                });
                totalEmailsProcessed += result.emailsProcessed || 0;
                totalTransactionsSaved += result.transactionsSaved || 0;
            }
            catch (error) {
                this.logger.error(`Failed to sync connection ${connection.id}`, error.stack);
                results.push({
                    connectionId: connection.id,
                    email: connection.email,
                    success: false,
                    error: error.message,
                });
            }
        }
        return {
            success: true,
            message: `Synced ${connections.length} connection(s)`,
            connectionsProcessed: connections.length,
            totalEmailsProcessed,
            totalTransactionsSaved,
            results,
        };
    }
    async processStatementAttachment(userId, user, accessToken, messageId, attachment, emailMessageId) {
        const bytes = await this.gmailOAuthService.fetchAttachment(accessToken, messageId, attachment.attachmentId);
        const tmpPath = path.join(os.tmpdir(), `statement-${messageId}-${Date.now()}-${attachment.filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
        try {
            await fs.writeFile(tmpPath, bytes);
            const result = await this.bankStatementParserService.parseStatement({
                userId,
                user,
                filePath: tmpPath,
                useAutoGeneration: true,
            });
            this.logger.log(`Parsed statement attachment ${attachment.filename}: ${result.transactions.length} transaction(s), ` +
                `bank: ${result.bankName || 'unknown'}, confidence: ${result.confidence}%`);
            return result.transactions.map((t) => ({
                amount: Math.abs(t.amount),
                currency: 'INR',
                description: t.description,
                date: t.date,
                type: (t.transactionType === 'income' || t.type === 'credit' ? 'income' : 'expense'),
                confidence: Math.min(result.confidence, 100) / 100,
                emailMessageId,
            }));
        }
        finally {
            await fs.unlink(tmpPath).catch(() => undefined);
        }
    }
    async saveEmailMessage(userId, connectionId, message, headers, body) {
        const existing = await this.emailMessageRepository.findOne({
            where: { messageId: message.id },
        });
        if (existing) {
            return existing;
        }
        const emailMessage = this.emailMessageRepository.create({
            userId,
            connectionId,
            messageId: message.id,
            threadId: message.threadId,
            fromAddress: headers.from,
            toAddress: headers.to,
            subject: headers.subject,
            emailDate: new Date(headers.date || Date.now()),
            textContent: body.text,
            htmlContent: body.html,
            headers: headers,
            parsingStatus: entities_1.EmailParsingStatus.PENDING,
            parseAttempts: 0,
            bodySizeBytes: (body.text?.length || 0) + (body.html?.length || 0),
            labels: [],
        });
        return this.emailMessageRepository.save(emailMessage);
    }
    async updateEmailMessageWithParsedData(emailMessageId, parsedData, aiConfig) {
        const emailMessage = await this.emailMessageRepository.findOne({
            where: { id: emailMessageId },
        });
        if (!emailMessage) {
            return;
        }
        const existingParsedData = emailMessage.parsedData || {
            transactions: [],
            orders: [],
        };
        emailMessage.parsedData = {
            transactions: [
                ...(existingParsedData.transactions || []),
                ...(parsedData.transactions || []),
            ],
            orders: [...(existingParsedData.orders || []), ...(parsedData.orders || [])],
            aiProvider: aiConfig.provider,
            aiModel: aiConfig.model,
        };
        if (parsedData.transactions?.length > 0 || parsedData.orders?.length > 0) {
            emailMessage.parsingStatus = entities_1.EmailParsingStatus.SUCCESS;
        }
        else {
            emailMessage.parsingStatus = entities_1.EmailParsingStatus.SKIPPED;
        }
        await this.emailMessageRepository.save(emailMessage);
    }
    async ensureValidToken(connection) {
        const now = new Date();
        const expiresAt = connection.tokenExpiresAt;
        if (!expiresAt || expiresAt.getTime() - now.getTime() < 5 * 60 * 1000) {
            if (!connection.refreshToken) {
                throw new common_1.BadRequestException('Refresh token not available');
            }
            const refreshed = await this.gmailOAuthService.refreshAccessToken(connection.refreshToken);
            connection.accessToken = refreshed.accessToken;
            connection.tokenExpiresAt = refreshed.expiresAt;
            await this.emailConnectionRepository.save(connection);
            return refreshed.accessToken;
        }
        return connection.accessToken;
    }
    async markTransactionAsSaved(emailMessageId, transactionId) {
        const emailMessage = await this.emailMessageRepository.findOne({
            where: { id: emailMessageId },
        });
        if (!emailMessage || !emailMessage.parsedData) {
            return;
        }
        const parsedData = emailMessage.parsedData;
        if (parsedData.transactions) {
            parsedData.transactions = parsedData.transactions.map((t) => ({
                ...t,
                saved: true,
                transactionId,
            }));
        }
        emailMessage.parsedData = parsedData;
        await this.emailMessageRepository.save(emailMessage);
    }
    async saveExtractedTransactions(userId, extractedTransactions) {
        if (!extractedTransactions || extractedTransactions.length === 0) {
            return [];
        }
        let defaultAccount = await this.accountRepository.findOne({
            where: { userId },
            order: { createdAt: 'ASC' },
        });
        if (!defaultAccount) {
            defaultAccount = this.accountRepository.create({
                userId,
                name: 'Email Transactions',
                type: 'wallet',
                balance: 0,
                currency: 'INR',
                description: 'Auto-created account for email-synced transactions',
            });
            defaultAccount = await this.accountRepository.save(defaultAccount);
        }
        const transactionDateMap = new Map();
        const amounts = [];
        const dateRanges = [];
        for (const extracted of extractedTransactions) {
            const transactionDate = new Date(extracted.date);
            const key = `${extracted.amount}-${extracted.description}-${transactionDate.toISOString().split('T')[0]}`;
            transactionDateMap.set(key, { extracted, date: transactionDate });
            amounts.push(extracted.amount);
            const dateStart = new Date(transactionDate);
            dateStart.setDate(dateStart.getDate() - 2);
            const dateEnd = new Date(transactionDate);
            dateEnd.setDate(dateEnd.getDate() + 2);
            dateRanges.push({ amount: extracted.amount, dateStart, dateEnd });
        }
        const exactMatchPromises = extractedTransactions.map(async (extracted) => {
            const transactionDate = new Date(extracted.date);
            return this.transactionRepository.findOne({
                where: {
                    userId,
                    description: extracted.description,
                    amount: extracted.amount,
                    date: transactionDate,
                },
            });
        });
        const exactMatches = await Promise.all(exactMatchPromises);
        const uniqueAmounts = [...new Set(amounts)];
        const potentialFuzzyMatches = await this.transactionRepository
            .createQueryBuilder('transaction')
            .where('transaction.userId = :userId', { userId })
            .andWhere('transaction.amount IN (:...amounts)', { amounts: uniqueAmounts })
            .getMany();
        const fuzzyMatchSet = new Set();
        for (const extracted of extractedTransactions) {
            const transactionDate = new Date(extracted.date);
            const dateStart = new Date(transactionDate);
            dateStart.setDate(dateStart.getDate() - 2);
            const dateEnd = new Date(transactionDate);
            dateEnd.setDate(dateEnd.getDate() + 2);
            const similarTransactions = potentialFuzzyMatches.filter((tx) => {
                if (tx.amount !== extracted.amount)
                    return false;
                const txDate = new Date(tx.date);
                return txDate >= dateStart && txDate <= dateEnd;
            });
            if (similarTransactions.length > 0) {
                const isSimilar = similarTransactions.some((tx) => {
                    const similarity = this.calculateStringSimilarity(tx.description.toLowerCase(), extracted.description.toLowerCase());
                    return similarity > 0.7;
                });
                if (isSimilar) {
                    fuzzyMatchSet.add(`${extracted.amount}-${extracted.description}`);
                }
            }
        }
        const savedTransactions = [];
        const dateWindow = await (0, date_window_1.loadDateWindow)(this.transactionRepository.manager, userId);
        for (const extracted of extractedTransactions) {
            try {
                const transactionDate = new Date(extracted.date);
                const fuzzyKey = `${extracted.amount}-${extracted.description}`;
                const isExactDuplicate = exactMatches.some((match) => {
                    if (!match)
                        return false;
                    return (match.description === extracted.description &&
                        match.amount === extracted.amount &&
                        new Date(match.date).toISOString().split('T')[0] ===
                            transactionDate.toISOString().split('T')[0]);
                });
                if (isExactDuplicate) {
                    this.logger.log(`Exact duplicate transaction found, skipping: ${extracted.description}`);
                    continue;
                }
                if (fuzzyMatchSet.has(fuzzyKey)) {
                    this.logger.log(`Fuzzy duplicate transaction found, skipping: ${extracted.description} (similar to existing transaction within ±2 days)`);
                    continue;
                }
                if ((0, date_window_1.lockError)(dateWindow, extracted.date))
                    continue;
                const categorization = await this.emailCategorizationService.categorizeTransaction(userId, extracted.merchant, extracted.description, extracted.amount, extracted.type);
                const transaction = this.transactionRepository.create({
                    userId,
                    createdByUserId: userId,
                    accountId: defaultAccount.id,
                    type: extracted.type === 'income' ? entities_1.TransactionType.INCOME : entities_1.TransactionType.EXPENSE,
                    amount: extracted.amount,
                    currency: extracted.currency || 'INR',
                    description: extracted.description,
                    date: new Date(extracted.date),
                    notes: `Auto-imported from email. Confidence: ${extracted.confidence}`,
                    merchantName: extracted.merchant || null,
                    categoryId: categorization.categoryId,
                    sourceKind: entities_1.TransactionSource.IMPORT_EMAIL,
                    metadata: {
                        source: 'email',
                        emailMessageId: extracted.emailMessageId,
                        ...extracted.contextSnapshot,
                        confidence: extracted.confidence,
                        categoryConfidence: categorization.confidence,
                    },
                    isVerified: extracted.confidence >= 0.85,
                });
                const saved = (await this.transactionRepository.save(transaction));
                savedTransactions.push(saved);
                if (extracted.emailMessageId) {
                    await this.markTransactionAsSaved(extracted.emailMessageId, saved.id);
                }
                this.logger.log(`Saved email transaction: ${saved.description} - $${saved.amount}`);
            }
            catch (error) {
                this.logger.error(`Failed to save transaction: ${extracted.description}`, error);
            }
        }
        return savedTransactions;
    }
    buildGmailQuery(preferences) {
        const queries = [];
        queries.push('newer_than:30d');
        if (preferences?.filterLabels && preferences.filterLabels.length > 0) {
            const labels = preferences.filterLabels.map((l) => `label:${l}`).join(' OR ');
            queries.push(`(${labels})`);
        }
        if (preferences?.filterSenders && preferences.filterSenders.length > 0) {
            const senders = preferences.filterSenders.map((s) => `from:${s}`).join(' OR ');
            queries.push(`(${senders})`);
        }
        return queries.join(' ');
    }
    async updatePreferences(userId, connectionId, preferencesDto) {
        const connection = await this.findConnection(userId, connectionId);
        connection.preferences = {
            ...connection.preferences,
            ...preferencesDto,
        };
        return this.emailConnectionRepository.save(connection);
    }
    async getSyncStatus(userId, connectionId) {
        const connection = await this.findConnection(userId, connectionId);
        return {
            connectionId: connection.id,
            status: connection.status,
            lastSyncAt: connection.lastSyncAt,
            isActive: connection.status === entities_1.EmailConnectionStatus.CONNECTED,
            provider: connection.provider,
            email: connection.email,
        };
    }
    async findConnection(userId, connectionId) {
        const connection = await this.emailConnectionRepository.findOne({
            where: { id: connectionId, userId },
        });
        if (!connection) {
            throw new common_1.NotFoundException('Email connection not found');
        }
        return connection;
    }
    async listEmails(userId, options) {
        const query = this.emailMessageRepository
            .createQueryBuilder('email')
            .where('email.userId = :userId', { userId })
            .orderBy('email.emailDate', 'DESC');
        if (options?.connectionId) {
            query.andWhere('email.connectionId = :connectionId', { connectionId: options.connectionId });
        }
        if (options?.parsingStatus) {
            query.andWhere('email.parsingStatus = :status', { status: options.parsingStatus });
        }
        if (options?.hasTransactions) {
            query.andWhere("email.contextSnapshot->>'transactions' IS NOT NULL");
            query.andWhere("jsonb_array_length(email.contextSnapshot->'transactions') > 0");
        }
        query.take(options?.limit || 50);
        query.skip(options?.offset || 0);
        const [emails, total] = await query.getManyAndCount();
        return {
            emails,
            total,
            limit: options?.limit || 50,
            offset: options?.offset || 0,
        };
    }
    async getEmail(userId, emailId) {
        const email = await this.emailMessageRepository.findOne({
            where: { id: emailId, userId },
            relations: ['connection'],
        });
        if (!email) {
            throw new common_1.NotFoundException('Email not found');
        }
        return email;
    }
    async reparseEmail(userId, emailId) {
        const emailMessage = await this.emailMessageRepository.findOne({
            where: { id: emailId, userId },
            relations: ['connection'],
        });
        if (!emailMessage) {
            throw new common_1.NotFoundException('Email not found');
        }
        const aiConfig = await this.aiProviderService.getOrCreateUserConfig(userId);
        try {
            emailMessage.parsingStatus = entities_1.EmailParsingStatus.PROCESSING;
            await this.emailMessageRepository.save(emailMessage);
            if (emailMessage.connection.preferences?.parseTransactions) {
                const transactions = await this.emailParserService.parseTransactions(userId, emailMessage.fromAddress, emailMessage.subject, emailMessage.textContent, emailMessage.htmlContent);
                await this.updateEmailMessageWithParsedData(emailMessage.id, { transactions }, aiConfig);
            }
            if (emailMessage.connection.preferences?.parseOrders) {
                const orders = await this.emailParserService.parseOrders(userId, emailMessage.fromAddress, emailMessage.subject, emailMessage.textContent, emailMessage.htmlContent);
                await this.updateEmailMessageWithParsedData(emailMessage.id, { orders }, aiConfig);
            }
            emailMessage.parsingStatus = entities_1.EmailParsingStatus.SUCCESS;
            emailMessage.parsedAt = new Date();
            emailMessage.parseAttempts += 1;
            await this.emailMessageRepository.save(emailMessage);
            return {
                success: true,
                message: 'Email reparsed successfully',
                email: emailMessage,
            };
        }
        catch (error) {
            emailMessage.parsingStatus = entities_1.EmailParsingStatus.FAILED;
            emailMessage.parsingError = error.message;
            emailMessage.parseAttempts += 1;
            await this.emailMessageRepository.save(emailMessage);
            throw new common_1.BadRequestException(`Failed to reparse email: ${error.message}`);
        }
    }
    async updateParsedData(userId, emailId, updatedData) {
        const emailMessage = await this.emailMessageRepository.findOne({
            where: { id: emailId, userId },
        });
        if (!emailMessage) {
            throw new common_1.NotFoundException('Email not found');
        }
        const originalData = emailMessage.parsedData;
        emailMessage.parsedData = {
            ...emailMessage.parsedData,
            ...updatedData,
        };
        emailMessage.manualEdits = {
            editedBy: userId,
            editedAt: new Date(),
            originalData,
            editedData: updatedData,
        };
        emailMessage.parsingStatus = entities_1.EmailParsingStatus.MANUALLY_EDITED;
        await this.emailMessageRepository.save(emailMessage);
        return {
            success: true,
            message: 'Parsed data updated successfully',
            email: emailMessage,
        };
    }
    async deleteEmail(userId, emailId) {
        const emailMessage = await this.emailMessageRepository.findOne({
            where: { id: emailId, userId },
        });
        if (!emailMessage) {
            throw new common_1.NotFoundException('Email not found');
        }
        await this.emailMessageRepository.remove(emailMessage);
        return {
            success: true,
            message: 'Email deleted successfully',
        };
    }
    calculateStringSimilarity(str1, str2) {
        if (str1 === str2)
            return 1;
        if (!str1 || !str2)
            return 0;
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0)
            return 1;
        const distance = this.levenshteinDistance(longer, shorter);
        return (longer.length - distance) / longer.length;
    }
    levenshteinDistance(str1, str2) {
        const matrix = [];
        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }
        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }
        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                }
                else {
                    matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, matrix[i][j - 1] + 1, matrix[i - 1][j] + 1);
                }
            }
        }
        return matrix[str2.length][str1.length];
    }
};
exports.EmailService = EmailService;
exports.EmailService = EmailService = EmailService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(entities_1.EmailConnection)),
    __param(1, (0, typeorm_1.InjectRepository)(entities_1.Transaction)),
    __param(2, (0, typeorm_1.InjectRepository)(entities_1.Account)),
    __param(3, (0, typeorm_1.InjectRepository)(entities_1.EmailMessage)),
    __param(4, (0, typeorm_1.InjectRepository)(entities_1.User)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        gmail_oauth_service_1.GmailOAuthService,
        email_parser_service_1.EmailParserService,
        email_categorization_service_1.EmailCategorizationService,
        ai_provider_service_1.AiProviderService,
        mail_service_1.MailService,
        bank_statement_parser_service_1.BankStatementParserService])
], EmailService);
