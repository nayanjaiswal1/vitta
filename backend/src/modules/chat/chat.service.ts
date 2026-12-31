import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { findCounted } from '../transactions/date-window';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { OpenAI } from 'openai';
import {
  Transaction,
  Account,
  TransactionType,
  TransactionSource,
  ChatConversation,
  ChatMessage,
  ChatMessageRole,
} from '@database/entities';
import {
  SendMessageDto,
  ProcessCommandDto,
  CreateConversationDto,
  UpdateConversationDto,
  GetConversationsDto,
  GetMessagesDto,
} from './dto/chat.dto';
import { NlpParserService } from '../nlp/nlp-parser.service';
import { IntentClassifierService } from '../nlp/intent-classifier.service';
import { EntityLinkerService } from '../nlp/entity-linker.service';
import { MessageIntent, EnrichedMessageDto } from '../nlp/dto/parsed-message.dto';
import {
  TransactionsService,
  CanonicalTransactionCreateInput,
} from '../transactions/transactions.service';
import { formatMoney, formatTotals } from '@common/utils/money';
import { TransactionScope, TransactionStatus } from '../transactions/dto/transaction.dto';

export interface ChatMessageDto {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface ConversationContext {
  messages: ChatMessageDto[];
  userId: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class ChatService {
  private openai: OpenAI;
  private conversations: Map<string, ConversationContext> = new Map();

  constructor(
    @InjectRepository(Transaction)
    private transactionRepository: Repository<Transaction>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(ChatConversation)
    private conversationRepository: Repository<ChatConversation>,
    @InjectRepository(ChatMessage)
    private messageRepository: Repository<ChatMessage>,
    private configService: ConfigService,
    private transactionsService: TransactionsService,
    private nlpParser: NlpParserService,
    private intentClassifier: IntentClassifierService,
    private entityLinker: EntityLinkerService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async sendMessage(userId: string, sendDto: SendMessageDto) {
    let conversationId = sendDto.conversationId;
    let conversation: ChatConversation | null = null;

    // Get or create conversation
    if (conversationId) {
      conversation = await this.conversationRepository.findOne({
        where: { id: conversationId, userId },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }
    } else {
      // Auto-create conversation on first message
      const newConv = await this.createConversation(userId, {
        title: await this.generateConversationTitle(sendDto.message),
      });
      conversationId = newConv.id;
      conversation = await this.conversationRepository.findOne({
        where: { id: conversationId },
      });
    }

    // Load conversation context for OpenAI
    let context = this.conversations.get(conversationId);
    if (!context) {
      // Load messages from database
      const messages = await this.messageRepository.find({
        where: { conversationId },
        order: { createdAt: 'ASC' },
      });

      context = {
        userId,
        messages: messages.map((msg) => ({
          role: msg.role as 'system' | 'user' | 'assistant',
          content: msg.content,
        })),
        metadata: conversation?.contextSnapshot || sendDto.context || {},
      };
      this.conversations.set(conversationId, context);
    }

    try {
      // Save user message to database
      await this.saveMessage(conversationId, ChatMessageRole.USER, sendDto.message);

      // Step 1: Parse message with NLP
      const parsed = await this.nlpParser.parseMessage(sendDto.message, userId);

      // Step 2: Classify intent (if not already classified well by parser)
      if (parsed.confidence < 0.7) {
        const classified = this.intentClassifier.classify(sendDto.message, parsed);
        parsed.intent = classified.intent;
        parsed.confidence = Math.max(parsed.confidence, classified.confidence);
      }

      // Step 3: Link entities to database
      const enriched = await this.entityLinker.linkEntities(parsed, userId, context.metadata);

      // Step 4: Handle based on intent
      let actionResult = null;
      let aiResponse = '';

      switch (enriched.intent) {
        case MessageIntent.CREATE_TRANSACTION:
          actionResult = await this.handleCreateTransaction(userId, enriched, context.metadata);
          aiResponse = this.generateTransactionConfirmation(enriched, actionResult);
          break;

        case MessageIntent.QUERY:
          actionResult = await this.handleQuery(userId, enriched);
          aiResponse = actionResult.message || 'Here are the results';
          break;

        case MessageIntent.ANALYSIS:
          actionResult = await this.handleAnalysis(userId, enriched);
          aiResponse = actionResult.message || 'Here is the analysis';
          break;

        case MessageIntent.GROUP_OPERATION:
          actionResult = await this.handleGroupOperation(userId, enriched);
          aiResponse = actionResult.message || 'LedgerGroup operation completed';
          break;

        case MessageIntent.HELP:
          aiResponse = this.getHelpMessage();
          break;

        default:
          // Fall back to OpenAI for unknown intents
          if (this.openai) {
            context.messages.push({ role: 'user', content: sendDto.message });
            const completion = await this.openai.chat.completions.create({
              model: 'gpt-3.5-turbo',
              messages: context.messages as any,
              temperature: 0.7,
              max_tokens: 500,
            });
            aiResponse = completion.choices[0]?.message?.content?.trim() || '';
            context.messages.push({ role: 'assistant', content: aiResponse });
          } else {
            aiResponse =
              "I'm not sure how to help with that. Try asking me to add an expense, show transactions, or analyze spending.";
          }
      }

      // Save assistant message to database
      await this.saveMessage(conversationId, ChatMessageRole.ASSISTANT, aiResponse, {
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

      // Step 5: Update conversation context
      context.metadata = {
        ...(await this.entityLinker.updateContext(enriched, context.metadata)),
        draftTransaction: actionResult?.draftTransaction || context.metadata?.draftTransaction,
        missingFields: actionResult?.missingFields || [],
        createdTransactionIds: actionResult?.transaction?.id
          ? [
              ...new Set([
                ...((context.metadata?.createdTransactionIds as string[]) || []),
                actionResult.transaction.id,
              ]),
            ]
          : context.metadata?.createdTransactionIds || [],
      };

      // Update conversation context snapshot in database
      if (conversation) {
        await this.conversationRepository.update(
          { id: conversationId },
          { contextSnapshot: context.metadata },
        );
      }

      // Step 6: Get next suggestions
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
    } catch (error) {
      throw new BadRequestException('Chat failed: ' + error.message);
    }
  }

  async getConversationHistory(userId: string, conversationId: string) {
    const context = this.conversations.get(conversationId);

    if (!context || context.userId !== userId) {
      return { messages: [] };
    }

    return {
      conversationId,
      messages: context.messages.filter((m) => m.role !== 'system'),
    };
  }

  async clearConversation(userId: string, conversationId: string) {
    const context = this.conversations.get(conversationId);

    if (context && context.userId === userId) {
      this.conversations.delete(conversationId);
    }

    return { message: 'Conversation cleared' };
  }

  async processCommand(userId: string, commandDto: ProcessCommandDto) {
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
        throw new BadRequestException('Unknown command: ' + command);
    }
  }

  async getSuggestions(_userId: string) {
    // Return common suggestions for quick actions
    return {
      data: [
        { text: 'Add an expense', command: 'Add 10 expense for coffee' },
        { text: 'Add income', command: 'Add 500 income from freelance' },
        { text: 'Check my balance', command: 'What is my total balance?' },
        { text: 'Spending this month', command: 'How much did I spend this month?' },
      ],
    };
  }

  private async executeCreateTransaction(userId: string, data: any) {
    try {
      const saved = (await this.transactionsService.create(userId, {
        ...data,
        date: new Date(data.date || new Date().toISOString().split('T')[0]),
        source: TransactionSource.MANUAL,
      })) as unknown as Transaction;

      return {
        success: true,
        transaction: saved,
        message: `Transaction created: ${saved.description}, ${formatMoney(Number(saved.amount), saved.currency)}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to create transaction. Please provide more details.',
      };
    }
  }

  /** What the accounts hold now: one account when asked for, else every active one. */
  private async getAccountBalance(userId: string, accountId?: string) {
    const accounts = await this.accountRepository.find({
      where: {
        userId,
        isActive: true,
        ...(accountId ? { id: accountId } : { includeInTotal: true }),
      },
      select: { id: true, name: true, balance: true, currency: true },
    });
    if (!accounts.length) {
      return { count: 0, message: 'You have no accounts yet. Add one to see your balance.' };
    }

    const total = formatTotals(accounts.map((a) => ({ amount: a.balance, currency: a.currency })));
    return {
      count: accounts.length,
      message: accountId
        ? `${accounts[0].name} has ${total}.`
        : `Your total balance is ${total} across ${accounts.length} account${accounts.length === 1 ? '' : 's'}.`,
    };
  }

  private async getSpending(userId: string, params: any) {
    const startDate = params.startDate || new Date();
    if (!params.startDate) {
      (startDate as Date).setMonth((startDate as Date).getMonth() - 1);
    }

    const endDate = params.endDate || new Date();

    const transactions = await findCounted(this.transactionRepository, {
      where: {
        userId,
        type: TransactionType.EXPENSE,
        date: Between(startDate, endDate),
      },
    });

    const total = transactions.reduce((sum, t) => sum + Number(t.amount), 0);

    return {
      total: Number(total.toFixed(2)),
      count: transactions.length,
      message: transactions.length
        ? `You spent ${formatTotals(transactions)} (${transactions.length} transactions)`
        : 'No spending found for those dates.',
    };
  }

  private checkOpenAIAvailability() {
    if (!this.openai) {
      throw new BadRequestException('Chat features require OpenAI API key to be configured.');
    }
  }

  private async handleCreateTransaction(
    userId: string,
    enriched: EnrichedMessageDto,
    conversationMetadata?: Record<string, any>,
  ) {
    const baseDraft = (conversationMetadata?.draftTransaction || {}) as Record<string, any>;
    const draftTransaction: Record<string, any> = await this.buildDraftTransaction(userId, {
      ...baseDraft,
      amount: enriched.amount ?? baseDraft.amount,
      description: enriched.description || baseDraft.description || 'Transaction',
      type: enriched.transactionType || baseDraft.type || TransactionType.EXPENSE,
      date: enriched.date || baseDraft.date || new Date().toISOString().split('T')[0],
      accountId: enriched.accountId || baseDraft.accountId,
      categoryId: enriched.categoryId || baseDraft.categoryId,
      mentions: enriched.mentions || baseDraft.mentions || [],
      participantIds: enriched.participantIds || baseDraft.participantIds || [],
      scope: baseDraft.scope || this.deriveScopeFromIntent(enriched),
      notes: baseDraft.notes || null,
    });

    const missingFields = this.getMissingFields(draftTransaction);
    const shouldSavePending =
      !!draftTransaction.amount && !!draftTransaction.accountId && missingFields.length > 0;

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
      const transactionInput: CanonicalTransactionCreateInput = {
        type: draftTransaction.type,
        amount: draftTransaction.amount,
        description: draftTransaction.description,
        date: new Date(draftTransaction.date),
        accountId: draftTransaction.accountId,
        categoryId: draftTransaction.categoryId,
        notes: draftTransaction.notes || undefined,
        source: TransactionSource.MANUAL,
        scope: draftTransaction.scope,
        status: shouldSavePending ? TransactionStatus.PENDING_REVIEW : TransactionStatus.CONFIRMED,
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
    } catch (error) {
      return {
        success: false,
        error: error.message,
        draftTransaction,
        missingFields,
        message: 'Failed to create transaction. Please check the details.',
      };
    }
  }

  private async handleQuery(userId: string, enriched: EnrichedMessageDto) {
    const text = enriched.originalMessage ?? '';
    // The linker fills in the default account when none is named; a question that names no
    // account is about all of them.
    const accountId = enriched.accountReference ? enriched.accountId : undefined;

    if (/\bbalance\b/i.test(text)) return this.getAccountBalance(userId, accountId);

    const where: any = { userId };
    if (enriched.categoryId) where.categoryId = enriched.categoryId;
    if (accountId) where.accountId = accountId;

    const range = this.queryRange(enriched);
    if (range) where.date = Between(...range);

    let verb = '';
    if (/\b(spen[dt]|spending|expenses?)\b/i.test(text)) {
      where.type = TransactionType.EXPENSE;
      verb = 'spent';
    } else if (/\b(earn(ed)?|income|received)\b/i.test(text)) {
      where.type = TransactionType.INCOME;
      verb = 'received';
    }

    // Totals count every match; only the newest 20 go back as rows.
    const [all, transactions] = await Promise.all([
      findCounted(this.transactionRepository, {
        where,
        select: { id: true, amount: true, type: true, currency: true },
      }),
      findCounted(this.transactionRepository, { where, take: 20, order: { date: 'DESC' } }),
    ]);

    const when = range ? ` ${enriched.dateExpression}` : '';
    const count = `${all.length} transaction${all.length === 1 ? '' : 's'}`;
    let message = `Found ${count}${when}.`;
    if (!all.length) message = `No matching transactions${when}.`;
    else if (verb) message = `You ${verb} ${formatTotals(all)}${when} (${count}).`;

    return { transactions, count: all.length, message };
  }

  /** The dates a question covers, as the user's words name them. */
  private queryRange({ dateExpression, date }: EnrichedMessageDto): [Date, Date] | null {
    const now = new Date();
    const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
    switch (dateExpression) {
      case undefined:
      case null:
        return null;
      case 'this month':
        return [new Date(y, m, 1), new Date(y, m + 1, 0)];
      case 'last month':
        return [new Date(y, m - 1, 1), new Date(y, m, 0)];
      case 'last week':
        return [new Date(y, m, d - 7), new Date(y, m, d)];
      default:
        return date ? [new Date(date), new Date(date)] : null;
    }
  }

  private async handleAnalysis(_userId: string, _enriched: EnrichedMessageDto) {
    // Simple analysis - could be enhanced with actual analytics service
    return {
      message:
        'I can\'t analyse spending here. Open Analytics & Reports, or ask "How much did I spend last month?"',
    };
  }

  private async handleGroupOperation(_userId: string, enriched: EnrichedMessageDto) {
    if (!enriched.groupId) {
      return {
        message: 'Please specify a group using @GroupName',
      };
    }

    return {
      message: "I can't change groups from chat. You can do that in Money & People.",
      groupId: enriched.groupId,
    };
  }

  private getHelpMessage(): string {
    return `I can help you with:

💰 **Add Transactions**
- "Paid 500 for groceries #Food"
- "Received 1000 salary"
- "Split 800 for dinner with @Amit equally #Food"

📊 **Query Finances**
- "How much did I spend last month?"
- "How much did I spend this month?"
- "What's my balance?"

Use @mentions for people/groups and #hashtags for tags!`;
  }

  private generateTransactionConfirmation(enriched: EnrichedMessageDto, result: any): string {
    if (!result.success) {
      return result.message || 'Failed to create transaction.';
    }

    const amount = formatMoney(Number(result.transaction.amount), result.transaction.currency);

    if (result.pendingReview) {
      return `Saved as pending review: ${result.transaction.description} for ${amount}`;
    }

    const parts = [`Recorded ${amount}`];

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

  private async buildDraftTransaction(
    userId: string,
    draft: Record<string, any>,
  ): Promise<Record<string, any>> {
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
      scope: draft.scope || TransactionScope.PERSONAL,
    };
  }

  private getMissingFields(draftTransaction: Record<string, any>) {
    const missingFields: string[] = [];

    if (!draftTransaction.amount) missingFields.push('amount');
    if (!draftTransaction.accountId) missingFields.push('account');
    if (!draftTransaction.scope) missingFields.push('scope');

    if (
      [TransactionScope.SHARED, TransactionScope.GROUP, TransactionScope.FAMILY].includes(
        draftTransaction.scope,
      ) &&
      !(draftTransaction.mentions?.length || draftTransaction.participantIds?.length)
    ) {
      missingFields.push('participants');
    }

    if (
      [TransactionScope.LEND, TransactionScope.BORROW].includes(draftTransaction.scope) &&
      !(draftTransaction.mentions?.length || draftTransaction.participantIds?.length)
    ) {
      missingFields.push('counterparty');
    }

    return missingFields;
  }

  private buildFollowUpQuestion(missingFields: string[]) {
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

  private deriveScopeFromIntent(enriched: EnrichedMessageDto) {
    if (String(enriched.transactionType) === 'group_expense') return TransactionScope.GROUP;
    if (enriched.groupId) return TransactionScope.GROUP;
    if ((enriched.mentions?.length || 0) > 0 || (enriched.participantIds?.length || 0) > 0) {
      return TransactionScope.SHARED;
    }
    return TransactionScope.PERSONAL;
  }

  private buildCollaborationMetadata(draftTransaction: Record<string, any>) {
    if (
      ![TransactionScope.SHARED, TransactionScope.GROUP, TransactionScope.FAMILY].includes(
        draftTransaction.scope,
      )
    ) {
      return null;
    }

    const mentions: string[] = draftTransaction.mentions || [];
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

  private buildTransactionCard(transaction: any) {
    return {
      kind: 'transaction_card',
      transactionId: transaction.id,
      title: transaction.description,
      subtitle: transaction.category?.name || transaction.scope || 'Transaction',
      amount: transaction.amount,
      currency: transaction.currency || 'USD',
      status: transaction.status,
      scope: transaction.scope,
      participantsSummary:
        transaction.collaboration?.participants
          ?.map((participant: any) => participant.displayName)
          .join(', ') || undefined,
      deepLink: `/transactions?transactionId=${transaction.id}`,
    };
  }

  // ==================== Conversation Management Methods ====================

  async createConversation(userId: string, dto: CreateConversationDto) {
    const conversation = this.conversationRepository.create({
      userId,
      title: dto.title || 'New Conversation',
      contextSnapshot: dto.metadata || {},
      lastMessageAt: new Date(),
    });

    const saved = await this.conversationRepository.save(conversation);

    // Add system message
    const systemMessage = this.messageRepository.create({
      conversationId: saved.id,
      role: ChatMessageRole.SYSTEM,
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

  async getConversations(userId: string, dto: GetConversationsDto) {
    const { limit = 20, offset = 0, includeArchived = false } = dto;

    const where: any = { userId };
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

  async getConversation(userId: string, conversationId: string) {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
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

  async updateConversation(userId: string, conversationId: string, dto: UpdateConversationDto) {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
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
      } as Record<string, unknown>;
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

  async deleteConversation(userId: string, conversationId: string) {
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    await this.conversationRepository.remove(conversation);

    return { message: 'Conversation deleted successfully' };
  }

  async getMessages(userId: string, conversationId: string, dto: GetMessagesDto) {
    const { limit = 50, offset = 0 } = dto;

    // Verify conversation belongs to user
    const conversation = await this.conversationRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const [messages, total] = await this.messageRepository.findAndCount({
      where: { conversationId },
      order: { createdAt: 'ASC' },
      take: limit,
      skip: offset,
    });

    return {
      data: messages
        .filter((msg) => msg.role !== ChatMessageRole.SYSTEM) // Don't return system messages
        .map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          intent: (msg.metadata as any)?.intent,
          confidence: (msg.metadata as any)?.confidence,
          parsedData: (msg.metadata as any)?.parsedData,
          actionResult: (msg.metadata as any)?.actionResult,
          metadata: msg.metadata,
          createdAt: msg.createdAt,
        })),
      total,
      limit,
      offset,
    };
  }

  private async saveMessage(
    conversationId: string,
    role: ChatMessageRole,
    content: string,
    options?: {
      intent?: string;
      confidence?: number;
      parsedData?: Record<string, any>;
      actionResult?: Record<string, any>;
      metadata?: Record<string, any>;
    },
  ) {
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
      } as Record<string, unknown>,
    });

    const saved = await this.messageRepository.save(message);

    // Update conversation's lastMessageAt
    await this.conversationRepository.update({ id: conversationId }, { lastMessageAt: new Date() });

    return saved;
  }

  private async generateConversationTitle(firstMessage: string): Promise<string> {
    // Extract a meaningful title from the first message
    const words = firstMessage.split(' ').slice(0, 6);
    let title = words.join(' ');

    if (firstMessage.length > 50) {
      title += '...';
    }

    // Capitalize first letter
    title = title.charAt(0).toUpperCase() + title.slice(1);

    return title || 'New Conversation';
  }
}
