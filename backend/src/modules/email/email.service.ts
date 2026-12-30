import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  EmailConnection,
  EmailProvider,
  Transaction,
  TransactionType,
  Account,
  EmailMessage,
  EmailParsingStatus,
  TransactionSource,
  EmailConnectionStatus,
  User,
} from '@database/entities';
import { ConnectEmailDto, SyncEmailDto, EmailPreferencesDto } from './dto/email.dto';
import { GmailOAuthService } from './gmail-oauth.service';
import { EmailParserService } from './email-parser.service';
import { EmailCategorizationService } from './email-categorization.service';
import { AiProviderService } from '@modules/ai/ai-provider.service';
import { MailService } from '../mail/mail.service';
import { BankStatementParserService } from '../import/bank-statement-parser.service';
import { lockError, loadDateWindow } from '../transactions/date-window';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @InjectRepository(EmailConnection)
    private emailConnectionRepository: Repository<EmailConnection>,
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(EmailMessage)
    private emailMessageRepository: Repository<EmailMessage>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private gmailOAuthService: GmailOAuthService,
    private emailParserService: EmailParserService,
    private emailCategorizationService: EmailCategorizationService,
    private aiProviderService: AiProviderService,
    private mailService: MailService,
    private bankStatementParserService: BankStatementParserService,
  ) {}

  /**
   * Send transactional email using the MailService
   */
  async send(options: {
    to: string;
    subject: string;
    template?: string;
    context?: Record<string, any>;
    html?: string;
    text?: string;
  }): Promise<void> {
    try {
      await this.mailService.sendMail({
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      });
      this.logger.log(`Email sent successfully to ${options.to} with subject: ${options.subject}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${options.to}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get Gmail OAuth authorization URL
   */
  getGmailAuthUrl() {
    return {
      authUrl: this.gmailOAuthService.getAuthUrl(),
    };
  }

  /**
   * Complete Gmail OAuth connection
   */
  async connectEmail(userId: string, connectDto: ConnectEmailDto) {
    // Check if connection already exists
    const existing = await this.emailConnectionRepository.findOne({
      where: { userId, email: connectDto.email },
    });

    if (existing) {
      throw new BadRequestException('Email connection already exists');
    }

    let connection: EmailConnection;

    if (connectDto.provider === EmailProvider.GMAIL && connectDto.accessToken) {
      // OAuth flow
      connection = this.emailConnectionRepository.create({
        userId,
        provider: connectDto.provider,
        email: connectDto.email,
        accessToken: connectDto.accessToken,
        refreshToken: connectDto.refreshToken,
        tokenExpiresAt: connectDto.tokenExpiresAt,
        status: EmailConnectionStatus.CONNECTED,
        preferences: {
          syncIntervalMinutes: 60,
          parseTransactions: true,
          parseOrders: true,
        },
      });
    } else {
      throw new BadRequestException('Only Gmail OAuth is supported currently');
    }

    return this.emailConnectionRepository.save(connection);
  }

  /**
   * Handle OAuth callback
   */
  async handleOAuthCallback(userId: string, code: string) {
    try {
      const tokens = await this.gmailOAuthService.getTokensFromCode(code);

      // Check if connection already exists
      let connection = await this.emailConnectionRepository.findOne({
        where: { userId, email: tokens.email },
      });

      if (connection) {
        // Update existing connection
        connection.accessToken = tokens.accessToken;
        connection.refreshToken = tokens.refreshToken;
        connection.tokenExpiresAt = tokens.expiresAt;
        connection.status = EmailConnectionStatus.CONNECTED;
        connection.status = EmailConnectionStatus.CONNECTED;
      } else {
        // Create new connection
        connection = this.emailConnectionRepository.create({
          userId,
          provider: EmailProvider.GMAIL,
          email: tokens.email,
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokenExpiresAt: tokens.expiresAt,
          status: EmailConnectionStatus.CONNECTED,
          preferences: {
            syncIntervalMinutes: 60,
            parseTransactions: true,
            parseOrders: true,
          },
        });
      }

      return this.emailConnectionRepository.save(connection);
    } catch (error) {
      this.logger.error('OAuth callback failed', error);
      throw new BadRequestException('Failed to connect Gmail account');
    }
  }

  async disconnectEmail(userId: string, connectionId: string) {
    const connection = await this.findConnection(userId, connectionId);
    connection.status = EmailConnectionStatus.DISCONNECTED;
    return this.emailConnectionRepository.save(connection);
  }

  async getConnections(userId: string) {
    return this.emailConnectionRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Sync emails and extract transactions/orders
   */
  async syncEmails(userId: string, syncDto: SyncEmailDto) {
    // If no connectionId provided, sync all active connections
    if (!syncDto.connectionId) {
      const result = await this.syncAllConnections(userId);
      // Return with consistent property names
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

    if (connection.status !== EmailConnectionStatus.CONNECTED) {
      throw new BadRequestException('Email connection is not active');
    }

    if (connection.provider !== EmailProvider.GMAIL) {
      throw new BadRequestException('Only Gmail is supported currently');
    }

    try {
      connection.status = EmailConnectionStatus.SYNCING;
      await this.emailConnectionRepository.save(connection);

      // Refresh token if needed
      const accessToken = await this.ensureValidToken(connection);

      // Fetch emails using Gmail API
      let emailData;
      if (connection.lastSyncHistoryId) {
        // Incremental sync using history API
        emailData = await this.gmailOAuthService.fetchEmailsSinceHistory(
          accessToken,
          connection.lastSyncHistoryId,
        );
      } else {
        // Full sync with configurable batch size
        const batchSize = parseInt(process.env.EMAIL_SYNC_BATCH_SIZE || '50', 10);
        const maxPages = parseInt(process.env.EMAIL_SYNC_MAX_PAGES || '10', 10);

        const query = this.buildGmailQuery(connection.preferences);
        emailData = await this.gmailOAuthService.fetchEmails(accessToken, {
          maxResults: batchSize,
          query,
        });

        // Limit total pages to prevent excessive processing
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

          // Update progress
          this.logger.debug(
            `Fetched page ${pageCount}/${maxPages} for connection ${connection.id}`,
          );
        }

        emailData = {
          messages: allMessages,
          historyId: emailData.historyId,
        };

        this.logger.log(
          `Fetched ${allMessages.length} total messages across ${pageCount} pages for ${connection.email}`,
        );
      }

      const { messages, historyId } = emailData;
      const extractedTransactions = [];
      const extractedOrders = [];

      // Get user's AI config to track which provider was used
      const aiConfig = await this.aiProviderService.getOrCreateUserConfig(userId);
      // Needed for password-pattern generation when unlocking statement PDFs (see below)
      const user = await this.userRepository.findOne({ where: { id: userId } });

      // Parse each email
      for (const message of messages) {
        const headers = this.gmailOAuthService.extractHeaders(message);
        const body = this.gmailOAuthService.extractEmailBody(message);

        // Save raw email to database first
        const emailMessage = await this.saveEmailMessage(
          userId,
          connection.id,
          message,
          headers,
          body,
        );

        try {
          // Extract transactions. Not gated on isBulkMail (List-Unsubscribe) — that blunt
          // signal was rejecting real transactional mail from senders (e.g. CRED) that carry
          // an unsubscribe header even on payment confirmations. extractPrimaryAmount's own
          // windowed "your/masked-account" check is the precise fix for third-party news
          // copy (the original problem) without that false-negative cost.
          if (connection.preferences?.parseTransactions) {
            const transactions = await this.emailParserService.parseTransactions(
              userId,
              headers.from,
              headers.subject,
              body.text,
              body.html,
            );
            extractedTransactions.push(
              ...transactions.map((t) => ({ ...t, emailMessageId: emailMessage.id })),
            );

            // Update email message with parsed data
            await this.updateEmailMessageWithParsedData(
              emailMessage.id,
              { transactions },
              aiConfig,
            );
          }

          // Extract orders (promotional/marketing bulk mail produces the same kind of noise
          // here as it does for transactions — e.g. a "Sale ends tonight!" footer read as an
          // order — so skip it too)
          if (connection.preferences?.parseOrders && !headers.isBulkMail) {
            const orders = await this.emailParserService.parseOrders(
              userId,
              headers.from,
              headers.subject,
              body.text,
              body.html,
            );
            extractedOrders.push(...orders);

            // Update email message with order data
            await this.updateEmailMessageWithParsedData(emailMessage.id, { orders }, aiConfig);
          }

          // Detect and process bank/card e-statement PDFs (separate from single-transaction
          // alerts above): download the attachment, unlock it if password-protected using the
          // user's known password patterns (name/DOB variants — see PasswordGeneratorService),
          // and extract every transaction line it contains.
          if (connection.preferences?.parseTransactions && user) {
            const pdfAttachments = this.gmailOAuthService.findPdfAttachments(message);
            const looksLikeStatement = this.emailParserService.isStatementEmail(headers.subject);

            if (pdfAttachments.length > 0 && looksLikeStatement) {
              const statementTransactions = await this.processStatementAttachment(
                userId,
                user,
                accessToken,
                message.id!,
                pdfAttachments[0],
                emailMessage.id,
              );
              extractedTransactions.push(...statementTransactions);
            }
          }

          // Mark parsing as successful
          emailMessage.parsingStatus = EmailParsingStatus.SUCCESS;
          emailMessage.parsedAt = new Date();
          await this.emailMessageRepository.save(emailMessage);
        } catch (error) {
          // Mark parsing as failed
          emailMessage.parsingStatus = EmailParsingStatus.FAILED;
          emailMessage.parsingError = error.message;
          emailMessage.parseAttempts += 1;
          await this.emailMessageRepository.save(emailMessage);
          this.logger.error(`Failed to parse email ${emailMessage.id}`, error);
        }
      }

      // Save extracted transactions to database
      const savedTransactions = await this.saveExtractedTransactions(userId, extractedTransactions);

      // Update connection status
      connection.status = EmailConnectionStatus.CONNECTED;
      connection.lastSyncAt = new Date();
      if (historyId) {
        connection.lastSyncHistoryId = historyId;
      }
      (connection as any).metadata = {
        totalEmailsProcessed:
          ((connection as any).metadata?.totalEmailsProcessed || 0) + messages.length,
        transactionsExtracted:
          ((connection as any).metadata?.transactionsExtracted || 0) + extractedTransactions.length,
        ordersExtracted:
          ((connection as any).metadata?.ordersExtracted || 0) + extractedOrders.length,
      };
      await this.emailConnectionRepository.save(connection);

      return {
        success: true,
        emailsProcessed: messages.length,
        transactionsExtracted: extractedTransactions.length,
        transactionsSaved: savedTransactions.length,
        ordersExtracted: extractedOrders.length,
        transactions: savedTransactions, // Return saved transactions with IDs
        orders: extractedOrders,
      };
    } catch (error) {
      this.logger.error('Email sync failed', error);
      connection.status = EmailConnectionStatus.ERROR;
      connection.errorMessage = error.message;
      await this.emailConnectionRepository.save(connection);
      throw new BadRequestException('Email sync failed: ' + error.message);
    }
  }

  /**
   * Sync all active email connections for a user
   */
  private async syncAllConnections(userId: string) {
    const connections = await this.emailConnectionRepository.find({
      where: {
        userId,
        status: EmailConnectionStatus.CONNECTED,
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
      } catch (error) {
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

  /**
   * Download a statement PDF attachment, unlock it (stored/pattern-generated passwords) and
   * parse every transaction line from it. Returns the same shape saveExtractedTransactions
   * expects, so statement-derived transactions flow through the exact same save/dedup path as
   * single-transaction email alerts. Errors propagate to the caller's per-message try/catch.
   */
  private async processStatementAttachment(
    userId: string,
    user: User,
    accessToken: string,
    messageId: string,
    attachment: { filename: string; attachmentId: string },
    emailMessageId: string,
  ): Promise<
    Array<{
      amount: number;
      currency: string;
      description: string;
      date: string;
      type: 'income' | 'expense';
      merchant?: string;
      confidence: number;
      emailMessageId: string;
    }>
  > {
    const bytes = await this.gmailOAuthService.fetchAttachment(
      accessToken,
      messageId,
      attachment.attachmentId,
    );

    const tmpPath = path.join(
      os.tmpdir(),
      `statement-${messageId}-${Date.now()}-${attachment.filename.replace(/[^a-zA-Z0-9.-]/g, '_')}`,
    );

    try {
      await fs.writeFile(tmpPath, bytes);

      const result = await this.bankStatementParserService.parseStatement({
        userId,
        user,
        filePath: tmpPath,
        useAutoGeneration: true,
      });

      this.logger.log(
        `Parsed statement attachment ${attachment.filename}: ${result.transactions.length} transaction(s), ` +
          `bank: ${result.bankName || 'unknown'}, confidence: ${result.confidence}%`,
      );

      return result.transactions.map((t) => ({
        amount: Math.abs(t.amount),
        currency: 'INR',
        description: t.description,
        date: t.date,
        type: (t.transactionType === 'income' || t.type === 'credit' ? 'income' : 'expense') as
          | 'income'
          | 'expense',
        // The bank issued the statement; it isn't who each line paid. The merchant is read from
        // each line's description when the transaction is saved.
        confidence: Math.min(result.confidence, 100) / 100,
        emailMessageId,
      }));
    } finally {
      await fs.unlink(tmpPath).catch(() => undefined);
    }
  }

  /**
   * Ensure access token is valid, refresh if needed
   */
  /**
   * Save raw email message to database
   */
  private async saveEmailMessage(
    userId: string,
    connectionId: string,
    message: any,
    headers: any,
    body: any,
  ): Promise<EmailMessage> {
    // Check if email already exists (avoid duplicates)
    const existing = await this.emailMessageRepository.findOne({
      where: { messageId: message.id },
    });

    if (existing) {
      return existing;
    }

    // Create new email message record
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
      parsingStatus: EmailParsingStatus.PENDING,
      parseAttempts: 0,
      bodySizeBytes: (body.text?.length || 0) + (body.html?.length || 0),
      labels: [],
    });

    return this.emailMessageRepository.save(emailMessage) as Promise<EmailMessage>;
  }

  /**
   * Update email message with parsed transaction/order data
   */
  private async updateEmailMessageWithParsedData(
    emailMessageId: string,
    parsedData: { transactions?: any[]; orders?: any[] },
    aiConfig: any,
  ): Promise<void> {
    const emailMessage = await this.emailMessageRepository.findOne({
      where: { id: emailMessageId },
    });

    if (!emailMessage) {
      return;
    }

    // Merge with existing parsed data
    const existingParsedData = ((emailMessage as any).parsedData as any) || {
      transactions: [],
      orders: [],
    };

    ((emailMessage as any).parsedData as any) = {
      transactions: [
        ...(existingParsedData.transactions || []),
        ...(parsedData.transactions || []),
      ],
      orders: [...(existingParsedData.orders || []), ...(parsedData.orders || [])],
      aiProvider: aiConfig.provider,
      aiModel: aiConfig.model,
    };

    // Update status
    if (parsedData.transactions?.length > 0 || parsedData.orders?.length > 0) {
      emailMessage.parsingStatus = EmailParsingStatus.SUCCESS;
    } else {
      emailMessage.parsingStatus = EmailParsingStatus.SKIPPED;
    }

    await this.emailMessageRepository.save(emailMessage);
  }

  private async ensureValidToken(connection: EmailConnection): Promise<string> {
    const now = new Date();
    const expiresAt = connection.tokenExpiresAt;

    // If token expires in next 5 minutes, refresh it
    if (!expiresAt || expiresAt.getTime() - now.getTime() < 5 * 60 * 1000) {
      if (!connection.refreshToken) {
        throw new BadRequestException('Refresh token not available');
      }

      const refreshed = await this.gmailOAuthService.refreshAccessToken(connection.refreshToken);
      connection.accessToken = refreshed.accessToken;
      connection.tokenExpiresAt = refreshed.expiresAt;
      await this.emailConnectionRepository.save(connection);

      return refreshed.accessToken;
    }

    return connection.accessToken;
  }

  /**
   * Mark transaction in email message as saved
   */
  private async markTransactionAsSaved(
    emailMessageId: string,
    transactionId: string,
  ): Promise<void> {
    const emailMessage = await this.emailMessageRepository.findOne({
      where: { id: emailMessageId },
    });

    if (!emailMessage || !((emailMessage as any).parsedData as any)) {
      return;
    }

    // Update transactions in parsed data to mark as saved
    const parsedData = (emailMessage as any).parsedData as any;
    if (parsedData.transactions) {
      parsedData.transactions = parsedData.transactions.map((t: any) => ({
        ...t,
        saved: true,
        transactionId,
      }));
    }

    ((emailMessage as any).parsedData as any) = parsedData;
    await this.emailMessageRepository.save(emailMessage);
  }

  /**
   * Save extracted transactions to database
   */
  private async saveExtractedTransactions(
    userId: string,
    extractedTransactions: any[],
  ): Promise<Transaction[]> {
    if (!extractedTransactions || extractedTransactions.length === 0) {
      return [];
    }

    // Get user's default account (or create one if doesn't exist)
    let defaultAccount = await this.accountRepository.findOne({
      where: { userId },
      order: { createdAt: 'ASC' },
    });

    // If user has no accounts, create a default "Email Sync" account
    if (!defaultAccount) {
      defaultAccount = this.accountRepository.create({
        userId,
        name: 'Email Transactions',
        type: 'wallet' as any,
        balance: 0,
        currency: 'INR',
        description: 'Auto-created account for email-synced transactions',
      });
      defaultAccount = await this.accountRepository.save(defaultAccount);
    }

    // Batch duplicate detection: collect all amounts and date ranges first
    const transactionDateMap = new Map<string, { extracted: any; date: Date }>();
    const amounts: number[] = [];
    const dateRanges: { amount: number; dateStart: Date; dateEnd: Date }[] = [];

    // Prepare all transactions with their dates
    for (const extracted of extractedTransactions) {
      const transactionDate = new Date(extracted.date);
      const key = `${extracted.amount}-${extracted.description}-${transactionDate.toISOString().split('T')[0]}`;
      transactionDateMap.set(key, { extracted, date: transactionDate });
      amounts.push(extracted.amount);

      // Calculate date range for fuzzy matching (±2 days)
      const dateStart = new Date(transactionDate);
      dateStart.setDate(dateStart.getDate() - 2);
      const dateEnd = new Date(transactionDate);
      dateEnd.setDate(dateEnd.getDate() + 2);
      dateRanges.push({ amount: extracted.amount, dateStart, dateEnd });
    }

    // Batch query 1: Find exact matches (same amount, description, and date)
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

    // Batch query 2: Find potential fuzzy matches using IN clause for amounts
    const uniqueAmounts = [...new Set(amounts)];
    const potentialFuzzyMatches = await this.transactionRepository
      .createQueryBuilder('transaction')
      .where('transaction.userId = :userId', { userId })
      .andWhere('transaction.amount IN (:...amounts)', { amounts: uniqueAmounts })
      .getMany();

    // Filter fuzzy matches in memory (same amount and date within ±2 days)
    const fuzzyMatchSet = new Set<string>();
    for (const extracted of extractedTransactions) {
      const transactionDate = new Date(extracted.date);
      const dateStart = new Date(transactionDate);
      dateStart.setDate(dateStart.getDate() - 2);
      const dateEnd = new Date(transactionDate);
      dateEnd.setDate(dateEnd.getDate() + 2);

      const similarTransactions = potentialFuzzyMatches.filter((tx) => {
        if (tx.amount !== extracted.amount) return false;
        const txDate = new Date(tx.date);
        return txDate >= dateStart && txDate <= dateEnd;
      });

      if (similarTransactions.length > 0) {
        const isSimilar = similarTransactions.some((tx) => {
          const similarity = this.calculateStringSimilarity(
            tx.description.toLowerCase(),
            extracted.description.toLowerCase(),
          );
          return similarity > 0.7; // 70% similarity threshold
        });

        if (isSimilar) {
          fuzzyMatchSet.add(`${extracted.amount}-${extracted.description}`);
        }
      }
    }

    // Process transactions, skipping duplicates and rows in the locked range
    const savedTransactions: Transaction[] = [];
    const dateWindow = await loadDateWindow(this.transactionRepository.manager, userId);

    for (const extracted of extractedTransactions) {
      try {
        const transactionDate = new Date(extracted.date);
        const fuzzyKey = `${extracted.amount}-${extracted.description}`;

        // Skip exact duplicates
        const isExactDuplicate = exactMatches.some((match) => {
          if (!match) return false;
          return (
            match.description === extracted.description &&
            match.amount === extracted.amount &&
            new Date(match.date).toISOString().split('T')[0] ===
              transactionDate.toISOString().split('T')[0]
          );
        });

        if (isExactDuplicate) {
          this.logger.log(`Exact duplicate transaction found, skipping: ${extracted.description}`);
          continue;
        }

        // Skip fuzzy duplicates
        if (fuzzyMatchSet.has(fuzzyKey)) {
          this.logger.log(
            `Fuzzy duplicate transaction found, skipping: ${extracted.description} (similar to existing transaction within ±2 days)`,
          );
          continue;
        }

        if (lockError(dateWindow, extracted.date)) continue;

        // Auto-categorize transaction
        const categorization = await this.emailCategorizationService.categorizeTransaction(
          userId,
          extracted.merchant,
          extracted.description,
          extracted.amount,
          extracted.type,
        );

        // Create new transaction
        const transaction = (this.transactionRepository as any).create({
          userId,
          createdByUserId: userId,
          accountId: defaultAccount.id,
          type: extracted.type === 'income' ? TransactionType.INCOME : TransactionType.EXPENSE,
          amount: extracted.amount,
          // Email-parsed amounts are near-universally INR (₹/Rs) for this user base; default
          // there when a source didn't explicitly resolve a currency rather than falling back
          // to the entity's USD column default.
          currency: extracted.currency || 'INR',
          description: extracted.description,
          date: new Date(extracted.date),
          notes: `Auto-imported from email. Confidence: ${extracted.confidence}`,
          merchantName: extracted.merchant || null,
          categoryId: categorization.categoryId, // Auto-assigned category
          sourceKind: TransactionSource.IMPORT_EMAIL,
          metadata: {
            source: 'email',
            emailMessageId: extracted.emailMessageId, // Link to email message
            ...extracted.contextSnapshot,
            confidence: extracted.confidence,
            categoryConfidence: categorization.confidence, // Store categorization confidence
          },
          isVerified: extracted.confidence >= 0.85, // Auto-verify high confidence transactions
        });

        const saved = (await this.transactionRepository.save(
          transaction,
        )) as unknown as Transaction;
        savedTransactions.push(saved);

        // Update email message to mark transaction as saved
        if (extracted.emailMessageId) {
          await this.markTransactionAsSaved(extracted.emailMessageId, saved.id);
        }

        this.logger.log(`Saved email transaction: ${saved.description} - $${saved.amount}`);
      } catch (error) {
        this.logger.error(`Failed to save transaction: ${extracted.description}`, error);
      }
    }

    return savedTransactions;
  }

  /**
   * Build Gmail search query from preferences
   */
  private buildGmailQuery(preferences: any): string {
    const queries: string[] = [];

    // Default: last 30 days
    queries.push('newer_than:30d');

    // Filter by labels
    if (preferences?.filterLabels && preferences.filterLabels.length > 0) {
      const labels = preferences.filterLabels.map((l) => `label:${l}`).join(' OR ');
      queries.push(`(${labels})`);
    }

    // Filter by senders
    if (preferences?.filterSenders && preferences.filterSenders.length > 0) {
      const senders = preferences.filterSenders.map((s) => `from:${s}`).join(' OR ');
      queries.push(`(${senders})`);
    }

    return queries.join(' ');
  }

  async updatePreferences(
    userId: string,
    connectionId: string,
    preferencesDto: EmailPreferencesDto,
  ) {
    const connection = await this.findConnection(userId, connectionId);

    connection.preferences = {
      ...connection.preferences,
      ...preferencesDto,
    };

    return this.emailConnectionRepository.save(connection);
  }

  async getSyncStatus(userId: string, connectionId: string) {
    const connection = await this.findConnection(userId, connectionId);

    return {
      connectionId: connection.id,
      status: connection.status,
      lastSyncAt: connection.lastSyncAt,
      isActive: connection.status === EmailConnectionStatus.CONNECTED,
      provider: connection.provider,
      email: connection.email,
    };
  }

  private async findConnection(userId: string, connectionId: string) {
    const connection = await this.emailConnectionRepository.findOne({
      where: { id: connectionId, userId },
    });

    if (!connection) {
      throw new NotFoundException('Email connection not found');
    }

    return connection;
  }

  /**
   * List emails with parsed data
   */
  async listEmails(
    userId: string,
    options?: {
      connectionId?: string;
      parsingStatus?: EmailParsingStatus;
      hasTransactions?: boolean;
      limit?: number;
      offset?: number;
    },
  ) {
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

  /**
   * Get single email with details
   */
  async getEmail(userId: string, emailId: string) {
    const email = await this.emailMessageRepository.findOne({
      where: { id: emailId, userId },
      relations: { connection: true },
    });

    if (!email) {
      throw new NotFoundException('Email not found');
    }

    return email;
  }

  /**
   * Retrigger parsing for a specific email
   */
  async reparseEmail(userId: string, emailId: string) {
    const emailMessage = await this.emailMessageRepository.findOne({
      where: { id: emailId, userId },
      relations: { connection: true },
    });

    if (!emailMessage) {
      throw new NotFoundException('Email not found');
    }

    // Get user's AI config
    const aiConfig = await this.aiProviderService.getOrCreateUserConfig(userId);

    try {
      emailMessage.parsingStatus = EmailParsingStatus.PROCESSING;
      await this.emailMessageRepository.save(emailMessage);

      // Re-parse transactions
      if (emailMessage.connection.preferences?.parseTransactions) {
        const transactions = await this.emailParserService.parseTransactions(
          userId,
          emailMessage.fromAddress,
          emailMessage.subject,
          emailMessage.textContent,
          emailMessage.htmlContent,
        );

        // Update parsed data
        await this.updateEmailMessageWithParsedData(emailMessage.id, { transactions }, aiConfig);
      }

      // Re-parse orders
      if (emailMessage.connection.preferences?.parseOrders) {
        const orders = await this.emailParserService.parseOrders(
          userId,
          emailMessage.fromAddress,
          emailMessage.subject,
          emailMessage.textContent,
          emailMessage.htmlContent,
        );

        await this.updateEmailMessageWithParsedData(emailMessage.id, { orders }, aiConfig);
      }

      emailMessage.parsingStatus = EmailParsingStatus.SUCCESS;
      emailMessage.parsedAt = new Date();
      emailMessage.parseAttempts += 1;
      await this.emailMessageRepository.save(emailMessage);

      return {
        success: true,
        message: 'Email reparsed successfully',
        email: emailMessage,
      };
    } catch (error) {
      emailMessage.parsingStatus = EmailParsingStatus.FAILED;
      emailMessage.parsingError = error.message;
      emailMessage.parseAttempts += 1;
      await this.emailMessageRepository.save(emailMessage);

      throw new BadRequestException(`Failed to reparse email: ${error.message}`);
    }
  }

  /**
   * Manually update parsed transaction data
   */
  async updateParsedData(
    userId: string,
    emailId: string,
    updatedData: {
      transactions?: any[];
      orders?: any[];
    },
  ) {
    const emailMessage = await this.emailMessageRepository.findOne({
      where: { id: emailId, userId },
    });

    if (!emailMessage) {
      throw new NotFoundException('Email not found');
    }

    // Store original data for audit
    const originalData = (emailMessage as any).parsedData as any;

    // Update parsed data
    ((emailMessage as any).parsedData as any) = {
      ...((emailMessage as any).parsedData as any),
      ...updatedData,
    };

    // Track manual edits
    (emailMessage as any).manualEdits = {
      editedBy: userId,
      editedAt: new Date(),
      originalData,
      editedData: updatedData,
    };

    emailMessage.parsingStatus = EmailParsingStatus.MANUALLY_EDITED;

    await this.emailMessageRepository.save(emailMessage);

    return {
      success: true,
      message: 'Parsed data updated successfully',
      email: emailMessage,
    };
  }

  /**
   * Delete email message
   */
  async deleteEmail(userId: string, emailId: string) {
    const emailMessage = await this.emailMessageRepository.findOne({
      where: { id: emailId, userId },
    });

    if (!emailMessage) {
      throw new NotFoundException('Email not found');
    }

    await this.emailMessageRepository.remove(emailMessage);

    return {
      success: true,
      message: 'Email deleted successfully',
    };
  }

  /**
   * Calculate Levenshtein distance-based similarity between two strings
   * Returns a value between 0 (completely different) and 1 (identical)
   */
  private calculateStringSimilarity(str1: string, str2: string): number {
    if (str1 === str2) return 1;
    if (!str1 || !str2) return 0;

    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1;

    const distance = this.levenshteinDistance(longer, shorter);
    return (longer.length - distance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance between two strings
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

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
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1, // deletion
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }
}
