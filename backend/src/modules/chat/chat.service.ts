import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { OpenAI } from 'openai';
import { Response } from 'express';
import {
  Transaction,
  Category,
  Account,
  TransactionType,
  TransactionSourceType,
  ChatConversation,
  ChatMessage,
  ChatMessageRole,
} from '@database/entities';
import {
  SendMessageDto,
  ProcessCommandDto,
  ProcessDocumentDto,
  ConfirmProcessedDocumentDto,
  CreateConversationDto,
  UpdateConversationDto,
  GetConversationsDto,
  GetMessagesDto,
} from './dto/chat.dto';
import { DocumentProcessingService } from '../document-processing/document-processing.service';
import { DocumentProcessingProvider } from '@database/entities/document-processing-request.entity';
import { NlpParserService } from '../nlp/nlp-parser.service';
import { IntentClassifierService } from '../nlp/intent-classifier.service';
import { EntityLinkerService } from '../nlp/entity-linker.service';
import { MessageIntent, EnrichedMessageDto } from '../nlp/dto/parsed-message.dto';
import pdfParse = require('pdf-parse');
import { TransactionsService } from '../transactions/transactions.service';
import {
  PaymentMode,
  TransactionScope,
  TransactionStatus,
} from '../transactions/dto/transaction.dto';
import { StorageService } from '@common/storage/storage.service';
import { TransactionDocumentIngestionService } from '../transactions/transaction-document-ingestion.service';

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
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Account)
    private accountRepository: Repository<Account>,
    @InjectRepository(ChatConversation)
    private conversationRepository: Repository<ChatConversation>,
    @InjectRepository(ChatMessage)
    private messageRepository: Repository<ChatMessage>,
    private configService: ConfigService,
    private documentProcessingService: DocumentProcessingService,
    private transactionsService: TransactionsService,
    private transactionDocumentIngestionService: TransactionDocumentIngestionService,
    private nlpParser: NlpParserService,
    private intentClassifier: IntentClassifierService,
    private entityLinker: EntityLinkerService,
    private storageService: StorageService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    }
  }

  async sendMessage(userId: string, sendDto: SendMessageDto) {
    let conversationId = sendDto.conversationId;
    let conversation: ChatConversation | null = null;
    let isNewConversation = false;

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
      isNewConversation = true;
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
        metadata: conversation?.metadata || sendDto.context || {},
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
          aiResponse = actionResult.message || 'Group operation completed';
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

      // Update conversation metadata in database
      if (conversation) {
        await this.conversationRepository.update(
          { id: conversationId },
          { metadata: context.metadata },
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

  async streamMessage(userId: string, sendDto: SendMessageDto, res: Response) {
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

    // Load conversation context
    let context = this.conversations.get(conversationId);
    if (!context) {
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
        metadata: conversation?.metadata || sendDto.context || {},
      };
      this.conversations.set(conversationId, context);
    }

    // Save user message to database
    await this.saveMessage(conversationId, ChatMessageRole.USER, sendDto.message);

    // Check OpenAI availability
    this.checkOpenAIAvailability();

    // Add user message to context
    context.messages.push({ role: 'user', content: sendDto.message });

    // Send start event
    res.write(`data: ${JSON.stringify({ type: 'start', conversationId })}\n\n`);

    try {
      // Create streaming completion
      const stream = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: context.messages as any,
        temperature: 0.7,
        max_tokens: 500,
        stream: true,
      });

      let fullResponse = '';

      // Stream chunks to response
      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content || '';
        if (content) {
          fullResponse += content;
          res.write(`data: ${JSON.stringify({ type: 'chunk', content })}\n\n`);
        }
      }

      // Save assistant message to database
      await this.saveMessage(conversationId, ChatMessageRole.ASSISTANT, fullResponse);

      // Update context
      context.messages.push({ role: 'assistant', content: fullResponse });

      // Send done event
      res.write(`data: ${JSON.stringify({ type: 'done', conversationId })}\n\n`);
      res.end();
    } catch (error) {
      // Send error in SSE format
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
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

  async getSuggestions(userId: string) {
    // Return common suggestions for quick actions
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

  async processDocument(userId: string, file: Express.Multer.File, dto: ProcessDocumentDto) {
    try {
      const storedFile = await this.storageService.storeUploadedFile(file, { folder: 'chat' });

      const storedUpload: Express.Multer.File = {
        ...file,
        path: storedFile.filePath,
        filename: storedFile.fileName,
        destination: storedFile.filePath,
      } as Express.Multer.File;

      // Use DocumentProcessingService for multi-provider support
      // Convert provider to lowercase to match enum values (gemini, openai, ocr_space)
      const provider = dto.provider
        ? (dto.provider.toLowerCase() as DocumentProcessingProvider)
        : undefined;

      const result = await this.documentProcessingService.processDocument({
        userId,
        file: storedUpload,
        provider,
        accountId: dto.accountId,
      });

      const extractedData = result.response.extractedData as Record<string, any>;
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
    } catch (error) {
      throw new BadRequestException('Failed to process document: ' + error.message);
    }
  }

  private async processImageDocument(file: Express.Multer.File, categories: Category[]) {
    // Convert buffer to base64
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

      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Could not extract data from document');
      }

      const parsedData = JSON.parse(jsonMatch[0]);

      // Match category with user's categories
      const matchedCategory = categories.find(
        (c) => c.name.toLowerCase() === parsedData.category?.toLowerCase(),
      );

      return {
        ...parsedData,
        categoryId: matchedCategory?.id || null,
        categoryName: matchedCategory?.name || 'Uncategorized',
        type: parsedData.amount > 0 ? TransactionType.EXPENSE : TransactionType.INCOME,
      };
    } catch (error) {
      throw new Error('Failed to extract data from image: ' + error.message);
    }
  }

  private async processPDFDocument(file: Express.Multer.File, categories: Category[]) {
    try {
      if (!this.openai) {
        throw new Error('OpenAI API key not configured. PDF processing requires AI.');
      }

      // Parse PDF
      let pdfData;
      try {
        pdfData = await pdfParse(file.buffer);
      } catch (e) {
        throw new Error('Failed to parse PDF content. The file might be corrupted.');
      }

      const text = pdfData.text;

      if (!text || text.trim().length < 10) {
        throw new Error(
          'The PDF contains insufficient text (it might be a scanned image). Please use a native PDF or an image file.',
        );
      }

      const categoryList = categories.map((c) => `- ${c.name}`).join('\n');

      // Construct prompt for text-based extraction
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

      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('Could not extract JSON data from AI response');
      }

      const parsedData = JSON.parse(jsonMatch[0]);

      // Match category with user's categories
      const matchedCategory = categories.find(
        (c) => c.name.toLowerCase() === parsedData.category?.toLowerCase(),
      );

      return {
        ...parsedData,
        categoryId: matchedCategory?.id || null,
        categoryName: matchedCategory?.name || 'Uncategorized',
        type: parsedData.amount > 0 ? TransactionType.EXPENSE : TransactionType.INCOME,
      };
    } catch (error) {
      console.error(`PDF processing error: ${error.message}`);
      throw new BadRequestException(`PDF processing failed: ${error.message}`);
    }
  }

  private async executeCreateTransaction(userId: string, data: any) {
    try {
      const saved = (await this.transactionsService.create(userId, {
        ...data,
        date: new Date(data.date || new Date().toISOString().split('T')[0]),
        sourceType: TransactionSourceType.MANUAL,
      })) as unknown as Transaction;

      return {
        success: true,
        transaction: saved,
        message: `Transaction created: ${saved.description} - $${saved.amount}`,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        message: 'Failed to create transaction. Please provide more details.',
      };
    }
  }

  async confirmDocumentTransaction(userId: string, dto: ConfirmProcessedDocumentDto) {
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

  private async getAccountBalance(userId: string, accountId?: string) {
    // Simplified - would need to join with accounts
    const transactions = await this.transactionRepository.find({
      where: accountId ? { userId, accountId } : { userId },
      select: ['amount', 'type'],
    });

    const balance = transactions.reduce((sum, t) => {
      return t.type === TransactionType.INCOME ? sum + Number(t.amount) : sum - Number(t.amount);
    }, 0);

    return {
      balance: Number(balance.toFixed(2)),
      message: `Your balance is $${balance.toFixed(2)}`,
    };
  }

  private async getSpending(userId: string, params: any) {
    const startDate = params.startDate || new Date();
    if (!params.startDate) {
      (startDate as Date).setMonth((startDate as Date).getMonth() - 1);
    }

    const endDate = params.endDate || new Date();

    const transactions = await this.transactionRepository.find({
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
      message: `You spent $${total.toFixed(2)} (${transactions.length} transactions)`,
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
      paymentMode: baseDraft.paymentMode || null,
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
      const created = await this.transactionsService.create(userId, {
        type: draftTransaction.type,
        amount: draftTransaction.amount,
        description: draftTransaction.description,
        date: new Date(draftTransaction.date),
        accountId: draftTransaction.accountId,
        categoryId: draftTransaction.categoryId,
        notes: draftTransaction.notes || undefined,
        sourceType: TransactionSourceType.MANUAL,
        scope: draftTransaction.scope,
        paymentMode: draftTransaction.paymentMode || undefined,
        status: shouldSavePending ? TransactionStatus.PENDING_REVIEW : TransactionStatus.CONFIRMED,
        reviewRequired: shouldSavePending,
        reviewNotes: shouldSavePending ? `Missing fields: ${missingFields.join(', ')}` : undefined,
        metadata: {
          collaboration: this.buildCollaborationMetadata(draftTransaction),
          merchantName: draftTransaction.merchantName || null,
          chatDraftSource: true,
        },
      } as any);

      return {
        success: true,
        transaction: created,
        draftTransaction: null,
        missingFields: [],
        needsMoreInfo: false,
        pendingReview: shouldSavePending,
        transactionCard: this.buildTransactionCard(created as any),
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
    // Handle simple queries based on parsed data
    const where: any = { userId };

    if (enriched.categoryId) {
      where.categoryId = enriched.categoryId;
    }

    if (enriched.accountId) {
      where.accountId = enriched.accountId;
    }

    if (enriched.dateExpression) {
      // Handle date ranges
      if (enriched.dateExpression === 'last month') {
        const now = new Date();
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        where.date = Between(startOfLastMonth, endOfLastMonth);
      } else if (enriched.dateExpression === 'last week') {
        const now = new Date();
        const lastWeek = new Date(now.setDate(now.getDate() - 7));
        where.date = Between(lastWeek, new Date());
      }
    }

    const transactions = await this.transactionRepository.find({
      where,
      take: 20,
      order: { date: 'DESC' },
    });

    const total = transactions.reduce((sum, t) => {
      return t.type === TransactionType.INCOME ? sum + Number(t.amount) : sum - Number(t.amount);
    }, 0);

    return {
      transactions,
      count: transactions.length,
      total: Number(total.toFixed(2)),
      message: `Found ${transactions.length} transactions. Total: ${enriched.currency || '₹'}${Math.abs(total).toFixed(2)}`,
    };
  }

  private async handleAnalysis(userId: string, enriched: EnrichedMessageDto) {
    // Simple analysis - could be enhanced with actual analytics service
    return {
      message:
        'Analysis feature is being enhanced. For now, you can view your dashboard for detailed analytics.',
      suggestion: 'Try asking "show my spending last month" for specific queries.',
    };
  }

  private async handleGroupOperation(userId: string, enriched: EnrichedMessageDto) {
    if (!enriched.groupId) {
      return {
        message: 'Please specify a group using @GroupName',
      };
    }

    return {
      message:
        'Group operations feature is being enhanced. You can manage groups from the Groups section.',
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
- "Show my food expenses"
- "What's my balance?"

📈 **Analysis**
- "Analyze my spending"
- "Show budget status"

Use @mentions for people/groups and #hashtags for tags!`;
  }

  private generateTransactionConfirmation(enriched: EnrichedMessageDto, result: any): string {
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
      paymentMode: draft.paymentMode || null,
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

  private async createDraftFromDocument(
    userId: string,
    accountId: string | undefined,
    extractedData: Record<string, any>,
  ) {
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
      description:
        extractedData.description ||
        extractedData.merchantName ||
        extractedData.vendorName ||
        'Receipt',
      merchantName: extractedData.merchantName || extractedData.vendorName || null,
      date: extractedData.date || new Date().toISOString().split('T')[0],
      categoryId: extractedData.categoryId || null,
      accountId: resolvedAccountId || null,
      type: extractedData.type === 'income' ? TransactionType.INCOME : TransactionType.EXPENSE,
      scope: TransactionScope.PERSONAL,
      paymentMode: (extractedData.paymentMethod as PaymentMode | undefined) || null,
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

  // ==================== Conversation Management Methods ====================

  async createConversation(userId: string, dto: CreateConversationDto) {
    const conversation = this.conversationRepository.create({
      userId,
      title: dto.title || 'New Conversation',
      metadata: dto.metadata || {},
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
      metadata: saved.metadata,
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
        metadata: conv.metadata,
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
      metadata: conversation.metadata,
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
      conversation.metadata = { ...conversation.metadata, ...dto.metadata };
    }

    const updated = await this.conversationRepository.save(conversation);

    return {
      id: updated.id,
      title: updated.title,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      lastMessageAt: updated.lastMessageAt,
      isArchived: updated.isArchived,
      metadata: updated.metadata,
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
          intent: msg.intent,
          confidence: msg.confidence,
          parsedData: msg.parsedData,
          actionResult: msg.actionResult,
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
      intent: options?.intent,
      confidence: options?.confidence,
      parsedData: options?.parsedData,
      actionResult: options?.actionResult,
      metadata: options?.metadata,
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
