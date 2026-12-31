import { Injectable, Logger } from '@nestjs/common';
import {
  ParsedMessageDto,
  ExtractedEntity,
  MessageIntent,
  TransactionType,
  SplitMethod,
} from './dto/parsed-message.dto';

@Injectable()
export class NlpParserService {
  private readonly logger = new Logger(NlpParserService.name);

  // Regex patterns for entity extraction
  private readonly patterns = {
    // @mention - captures @username or @GroupName
    mention: /@([a-zA-Z0-9_]+)/g,

    // #hashtag - captures #tag
    hashtag: /#([a-zA-Z0-9_]+)/g,

    // Amount with currency symbols: ₹800, $50, 500rs, 1,500.50
    amount:
      /(?:₹|Rs\.?|INR|USD|\$|EUR|€)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)|(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees?|dollars?|euros?)/gi,

    // Numbers (fallback for amount detection)
    number: /\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b/g,

    // Split methods
    splitEqual: /\b(split|divide|share)\s+(equally|equal|evenly)\b/i,
    splitCustom: /\b(split|divide)\s+(?:as|into)\s+(.+)/i,

    // Date expressions
    dateToday: /\b(today|tonight)\b/i,
    dateYesterday: /\byesterday\b/i,
    dateTomorrow: /\btomorrow\b/i,
    dateLastWeek: /\blast\s+week\b/i,
    dateThisMonth: /\bthis\s+month\b/i,
    dateLastMonth: /\blast\s+month\b/i,
    dateNextWeek: /\bnext\s+week\b/i,
    dateSpecific: /\bon\s+(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?\b/i,

    // Transaction type indicators
    paid: /\b(paid|spent|expense|bought|purchased)\b/i,
    received: /\b(received|got|earned|income|credited)\b/i,
    transferred: /\b(transfer(?:red)?|moved|sent)\b/i,

    // Account references
    accountRef: /\b(?:from|in|using|via)\s+(my\s+)?([a-zA-Z\s]+(?:account|wallet|card|bank))\b/i,
  };

  async parseMessage(message: string, userId: string): Promise<ParsedMessageDto> {
    this.logger.log(`Parsing message: "${message}" for user ${userId}`);

    const parsed: ParsedMessageDto = {
      originalMessage: message,
      intent: MessageIntent.UNKNOWN,
      entities: [],
      confidence: 0.5,
      metadata: {},
    };

    // Step 1: Extract mentions
    const mentions = this.extractMentions(message);
    if (mentions.length > 0) {
      parsed.mentions = mentions.map((m) => m.value);
      parsed.entities.push(...mentions);
    }

    // Step 2: Extract hashtags
    const hashtags = this.extractHashtags(message);
    if (hashtags.length > 0) {
      parsed.hashtags = hashtags.map((h) => h.value);
      parsed.entities.push(...hashtags);
    }

    // Step 3: Extract amount and currency
    const amountEntity = this.extractAmount(message);
    if (amountEntity) {
      parsed.amount = amountEntity.value.amount;
      parsed.currency = amountEntity.value.currency;
      parsed.entities.push(amountEntity);
    }

    // Step 4: Detect split method
    const splitMethod = this.extractSplitMethod(message);
    if (splitMethod) {
      parsed.splitMethod = splitMethod.value;
      parsed.entities.push(splitMethod);
    }

    // Step 5: Extract date
    const dateEntity = this.extractDate(message);
    if (dateEntity) {
      parsed.date = dateEntity.value.date;
      parsed.dateExpression = dateEntity.value.expression;
      parsed.entities.push(dateEntity);
    }

    // Step 6: Extract account reference
    const accountRef = this.extractAccountReference(message);
    if (accountRef) {
      parsed.accountReference = accountRef.value;
      parsed.entities.push(accountRef);
    }

    // Step 7: Detect transaction type
    parsed.transactionType = this.detectTransactionType(message);

    // Step 8: Classify intent
    parsed.intent = this.classifyIntent(message, parsed);

    // Step 9: Extract description
    parsed.description = this.extractDescription(message, parsed);

    // Step 10: Calculate confidence
    parsed.confidence = this.calculateConfidence(parsed);

    this.logger.log(
      `Parsed result: Intent=${parsed.intent}, Amount=${parsed.amount}, Mentions=${parsed.mentions?.length || 0}`,
    );

    return parsed;
  }

  private extractMentions(message: string): ExtractedEntity[] {
    const mentions: ExtractedEntity[] = [];
    let match;

    const regex = new RegExp(this.patterns.mention);
    while ((match = regex.exec(message)) !== null) {
      mentions.push({
        type: 'mention',
        raw: match[0],
        value: match[1], // username without @
        position: { start: match.index, end: regex.lastIndex },
        confidence: 1.0,
      });
    }

    return mentions;
  }

  private extractHashtags(message: string): ExtractedEntity[] {
    const hashtags: ExtractedEntity[] = [];
    let match;

    const regex = new RegExp(this.patterns.hashtag);
    while ((match = regex.exec(message)) !== null) {
      hashtags.push({
        type: 'hashtag',
        raw: match[0],
        value: match[1], // tag without #
        position: { start: match.index, end: regex.lastIndex },
        confidence: 1.0,
      });
    }

    return hashtags;
  }

  private extractAmount(message: string): ExtractedEntity | null {
    let match;

    // Try currency symbols first
    const amountRegex = new RegExp(this.patterns.amount);
    match = amountRegex.exec(message);

    if (match) {
      const amountStr = match[1] || match[2];
      const amount = parseFloat(amountStr.replace(/,/g, ''));

      // Detect currency
      let currency = 'INR'; // default
      if (
        match[0].includes('₹') ||
        match[0].toLowerCase().includes('rs') ||
        match[0].toLowerCase().includes('rupee')
      ) {
        currency = 'INR';
      } else if (match[0].includes('$') || match[0].toLowerCase().includes('dollar')) {
        currency = 'USD';
      } else if (match[0].includes('€') || match[0].toLowerCase().includes('euro')) {
        currency = 'EUR';
      }

      return {
        type: 'amount',
        raw: match[0],
        value: { amount, currency },
        position: { start: match.index, end: amountRegex.lastIndex },
        confidence: 0.9,
      };
    }

    // Fallback: Try plain numbers
    // Simplified regex to catch any number sequence
    const numberRegex = /\b(\d+(?:,\d{3})*(?:\.\d+)?)\b/g;
    match = numberRegex.exec(message);

    if (match) {
      const amountStr = match[1];
      const amount = parseFloat(amountStr.replace(/,/g, ''));

      this.logger.log(`Fallback amount extraction: found ${amount} in "${message}"`);

      // Basic validation to avoid picking up small numbers that might be dates or counts
      // unless the context strongly suggests a transaction (handled by intent classifier)
      if (!isNaN(amount)) {
        return {
          type: 'amount',
          raw: match[0],
          value: { amount, currency: 'INR' }, // Default to INR
          position: { start: match.index, end: numberRegex.lastIndex },
          confidence: 0.7, // Lower confidence without symbol
        };
      }
    }

    return null;
  }

  private extractSplitMethod(message: string): ExtractedEntity | null {
    if (this.patterns.splitEqual.test(message)) {
      return {
        type: 'split',
        raw: message.match(this.patterns.splitEqual)[0],
        value: SplitMethod.EQUAL,
        confidence: 0.9,
      };
    }

    const customMatch = message.match(this.patterns.splitCustom);
    if (customMatch) {
      return {
        type: 'split',
        raw: customMatch[0],
        value: SplitMethod.CUSTOM,
        confidence: 0.7,
      };
    }

    return null;
  }

  private extractDate(message: string): ExtractedEntity | null {
    const now = new Date();

    if (this.patterns.dateToday.test(message)) {
      return {
        type: 'date',
        raw: message.match(this.patterns.dateToday)[0],
        value: { date: now, expression: 'today' },
        confidence: 1.0,
      };
    }

    if (this.patterns.dateYesterday.test(message)) {
      const yesterday = new Date(now);
      yesterday.setDate(yesterday.getDate() - 1);
      return {
        type: 'date',
        raw: message.match(this.patterns.dateYesterday)[0],
        value: { date: yesterday, expression: 'yesterday' },
        confidence: 1.0,
      };
    }

    if (this.patterns.dateTomorrow.test(message)) {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      return {
        type: 'date',
        raw: message.match(this.patterns.dateTomorrow)[0],
        value: { date: tomorrow, expression: 'tomorrow' },
        confidence: 1.0,
      };
    }

    if (this.patterns.dateThisMonth.test(message)) {
      return {
        type: 'date',
        raw: message.match(this.patterns.dateThisMonth)[0],
        value: { date: null, expression: 'this month' },
        confidence: 0.9,
      };
    }

    if (this.patterns.dateLastMonth.test(message)) {
      return {
        type: 'date',
        raw: message.match(this.patterns.dateLastMonth)[0],
        value: { date: null, expression: 'last month' },
        confidence: 0.9,
      };
    }

    if (this.patterns.dateLastWeek.test(message)) {
      return {
        type: 'date',
        raw: message.match(this.patterns.dateLastWeek)[0],
        value: { date: null, expression: 'last week' },
        confidence: 0.9,
      };
    }

    // Try specific date
    const specificMatch = message.match(this.patterns.dateSpecific);
    if (specificMatch) {
      const day = parseInt(specificMatch[1], 10);
      const month = parseInt(specificMatch[2], 10) - 1; // JS months are 0-indexed
      const year = specificMatch[3] ? parseInt(specificMatch[3], 10) : now.getFullYear();

      const date = new Date(year < 100 ? 2000 + year : year, month, day);
      return {
        type: 'date',
        raw: specificMatch[0],
        value: { date, expression: specificMatch[0] },
        confidence: 0.95,
      };
    }

    return null;
  }

  private extractAccountReference(message: string): ExtractedEntity | null {
    const match = message.match(this.patterns.accountRef);
    if (match) {
      return {
        type: 'account',
        raw: match[0],
        value: match[2].trim(), // account name
        confidence: 0.8,
      };
    }

    return null;
  }

  private detectTransactionType(message: string): TransactionType | null {
    if (this.patterns.paid.test(message)) {
      return TransactionType.EXPENSE;
    }

    if (this.patterns.received.test(message)) {
      return TransactionType.INCOME;
    }

    if (this.patterns.transferred.test(message)) {
      return TransactionType.TRANSFER;
    }

    return null;
  }

  private classifyIntent(message: string, parsed: ParsedMessageDto): MessageIntent {
    const lowerMessage = message.toLowerCase();

    // Help intent
    if (lowerMessage.includes('help') || lowerMessage.includes('how to')) {
      return MessageIntent.HELP;
    }

    // Analysis intent
    if (lowerMessage.match(/\b(analyze|analysis|insight|report|summary|trend)\b/)) {
      return MessageIntent.ANALYSIS;
    }

    // Query intent
    if (lowerMessage.match(/\b(how much|what|when|where|show|display|list|find)\b/)) {
      return MessageIntent.QUERY;
    }

    // LedgerGroup operation intent
    if (
      lowerMessage.match(/\b(settle|settlement|balance|owe|owed)\b/) &&
      parsed.mentions?.length > 0
    ) {
      return MessageIntent.GROUP_OPERATION;
    }

    // Settings intent
    if (lowerMessage.match(/\b(set|configure|change|update)\s+(my|default|preference)\b/)) {
      return MessageIntent.SETTINGS;
    }

    // Create transaction intent
    if (
      parsed.amount ||
      parsed.transactionType ||
      lowerMessage.match(/\b(add|create|record|log)\s+(transaction|expense|income)\b/)
    ) {
      return MessageIntent.CREATE_TRANSACTION;
    }

    return MessageIntent.UNKNOWN;
  }

  private extractDescription(message: string, parsed: ParsedMessageDto): string {
    let description = message;

    // Remove all extracted entities
    if (parsed.entities) {
      for (const entity of parsed.entities) {
        if (entity.raw) {
          description = description.replace(entity.raw, '');
        }
      }
    }

    // Remove common action words
    description = description.replace(
      /\b(paid|spent|received|got|add|create|record|for|on|at|in|using|via|from|to|with)\b/gi,
      '',
    );

    // Clean up whitespace
    description = description.replace(/\s+/g, ' ').trim();

    return description || 'Transaction';
  }

  private calculateConfidence(parsed: ParsedMessageDto): number {
    let confidence = 0;

    // Intent confidence
    if (parsed.intent !== MessageIntent.UNKNOWN) {
      confidence += 0.2;
    }

    // Amount confidence
    if (parsed.amount) {
      confidence += 0.25;
    }

    // Transaction type confidence
    if (parsed.transactionType) {
      confidence += 0.15;
    }

    // Entities confidence
    const entityCount = parsed.entities?.length || 0;
    if (entityCount > 0) {
      confidence += Math.min(0.3, entityCount * 0.1);
    }

    // Description confidence
    if (parsed.description && parsed.description.length > 2) {
      confidence += 0.1;
    }

    return Math.min(1.0, confidence);
  }
}
