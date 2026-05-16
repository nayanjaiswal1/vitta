import { Injectable, Logger } from '@nestjs/common';
import { MessageIntent, ParsedMessageDto, TransactionType } from './dto/parsed-message.dto';

@Injectable()
export class IntentClassifierService {
  private readonly logger = new Logger(IntentClassifierService.name);

  // Intent classification patterns with confidence scores
  private readonly intentPatterns = {
    [MessageIntent.CREATE_TRANSACTION]: [
      { pattern: /\b(paid|spent|bought|purchased|expense)\b/i, weight: 0.3 },
      { pattern: /\b(received|got|earned|income)\b/i, weight: 0.3 },
      { pattern: /\b(transfer(?:red)?|moved|sent)\b/i, weight: 0.3 },
      { pattern: /\b(add|create|record|log)\s+(transaction|expense|income)\b/i, weight: 0.4 },
      { pattern: /₹|Rs\.?|\$|USD|EUR|€|\d+(?:,\d{3})*(?:\.\d{2})?/, weight: 0.2 },
    ],
    [MessageIntent.QUERY]: [
      { pattern: /\b(how much|what|when|where|which)\b/i, weight: 0.3 },
      { pattern: /\b(show|display|list|find|search)\b/i, weight: 0.25 },
      { pattern: /\b(spent|expenses|transactions|balance)\b.*\?/, weight: 0.2 },
      { pattern: /\blast\s+(week|month|year|day)\b/i, weight: 0.15 },
      { pattern: /\b(in|on|for|during)\s+[a-z]+\b/i, weight: 0.1 },
    ],
    [MessageIntent.ANALYSIS]: [
      { pattern: /\b(analyze|analysis|insight|insights)\b/i, weight: 0.4 },
      { pattern: /\b(report|summary|overview)\b/i, weight: 0.3 },
      { pattern: /\b(trend|pattern|breakdown|distribution)\b/i, weight: 0.3 },
      { pattern: /\b(compare|comparison|vs|versus)\b/i, weight: 0.2 },
      { pattern: /\b(spending|savings|budget)\s+(habit|pattern|behavior)\b/i, weight: 0.3 },
    ],
    [MessageIntent.GROUP_OPERATION]: [
      { pattern: /\b(settle|settlement)\b/i, weight: 0.4 },
      { pattern: /\b(owe|owed|owing)\b/i, weight: 0.3 },
      { pattern: /\b(balance|balances)\b.*\bgroup\b/i, weight: 0.3 },
      { pattern: /\b(split|share|divide)\b/i, weight: 0.2 },
      { pattern: /@[a-zA-Z0-9_]+/, weight: 0.15 },
    ],
    [MessageIntent.SETTINGS]: [
      { pattern: /\b(set|setup|configure|config)\b/i, weight: 0.3 },
      { pattern: /\b(change|update|modify)\b.*\b(preference|setting|default)\b/i, weight: 0.3 },
      { pattern: /\b(my|default)\s+(account|category|currency)\b/i, weight: 0.2 },
      { pattern: /\b(enable|disable|turn\s+(?:on|off))\b/i, weight: 0.2 },
    ],
    [MessageIntent.HELP]: [
      { pattern: /\b(help|how\s+to|how\s+do\s+i|can\s+you)\b/i, weight: 0.4 },
      { pattern: /\bwhat\s+(is|are|can)\b/i, weight: 0.2 },
      { pattern: /\b(explain|show\s+me|tell\s+me)\b/i, weight: 0.2 },
      { pattern: /\?$/, weight: 0.1 },
    ],
  };

  classify(
    message: string,
    parsedData?: Partial<ParsedMessageDto>,
  ): { intent: MessageIntent; confidence: number } {
    this.logger.log(`Classifying intent for message: "${message}"`);

    const scores: Record<MessageIntent, number> = {
      [MessageIntent.CREATE_TRANSACTION]: 0,
      [MessageIntent.QUERY]: 0,
      [MessageIntent.ANALYSIS]: 0,
      [MessageIntent.GROUP_OPERATION]: 0,
      [MessageIntent.SETTINGS]: 0,
      [MessageIntent.HELP]: 0,
      [MessageIntent.UNKNOWN]: 0,
    };

    // Calculate scores for each intent
    for (const [intent, patterns] of Object.entries(this.intentPatterns)) {
      for (const { pattern, weight } of patterns) {
        if (pattern.test(message)) {
          scores[intent as MessageIntent] += weight;
        }
      }
    }

    // Boost scores based on parsed data
    if (parsedData) {
      if (parsedData.amount) {
        scores[MessageIntent.CREATE_TRANSACTION] += 0.3;
      }

      if (parsedData.transactionType) {
        scores[MessageIntent.CREATE_TRANSACTION] += 0.2;
      }

      if (parsedData.mentions && parsedData.mentions.length > 0) {
        scores[MessageIntent.GROUP_OPERATION] += 0.2;
        scores[MessageIntent.CREATE_TRANSACTION] += 0.15;
      }

      if (parsedData.splitMethod) {
        scores[MessageIntent.GROUP_OPERATION] += 0.25;
        scores[MessageIntent.CREATE_TRANSACTION] += 0.2;
      }

      if (parsedData.dateExpression === 'last month' || parsedData.dateExpression === 'last week') {
        scores[MessageIntent.QUERY] += 0.2;
        scores[MessageIntent.ANALYSIS] += 0.15;
      }
    }

    // Find intent with highest score
    let maxIntent = MessageIntent.UNKNOWN;
    let maxScore = 0;

    for (const [intent, score] of Object.entries(scores)) {
      if (score > maxScore) {
        maxScore = score;
        maxIntent = intent as MessageIntent;
      }
    }

    // If no strong intent found, check for transaction creation indicators
    if (maxScore < 0.3 && (parsedData?.amount || parsedData?.transactionType)) {
      maxIntent = MessageIntent.CREATE_TRANSACTION;
      maxScore = 0.5;
    }

    // Normalize confidence to 0-1 range
    const confidence = Math.min(1.0, maxScore);

    this.logger.log(`Classified intent: ${maxIntent} with confidence ${confidence.toFixed(2)}`);

    return { intent: maxIntent, confidence };
  }

  detectTransactionSubtype(
    message: string,
    intent: MessageIntent,
  ): { type: TransactionType | null; confidence: number } {
    if (intent !== MessageIntent.CREATE_TRANSACTION) {
      return { type: null, confidence: 0 };
    }

    const subtypeScores: Record<TransactionType, number> = {
      [TransactionType.EXPENSE]: 0,
      [TransactionType.INCOME]: 0,
      [TransactionType.TRANSFER]: 0,
      [TransactionType.GROUP_EXPENSE]: 0,
    };

    // LedgerEntry indicators
    if (/\b(paid|spent|bought|purchased|expense|bill|purchase)\b/i.test(message)) {
      subtypeScores[TransactionType.EXPENSE] += 0.4;
    }

    // Income indicators
    if (/\b(received|got|earned|income|salary|credit|refund)\b/i.test(message)) {
      subtypeScores[TransactionType.INCOME] += 0.4;
    }

    // Transfer indicators
    if (/\b(transfer(?:red)?|moved|sent)\b.*\b(to|from|between)\b/i.test(message)) {
      subtypeScores[TransactionType.TRANSFER] += 0.4;
    }

    // LedgerGroup expense indicators
    if (/\b(split|share|divide|equally|with)\b/i.test(message) && /@[a-zA-Z0-9_]+/.test(message)) {
      subtypeScores[TransactionType.GROUP_EXPENSE] += 0.5;
    } else if (/\b(split|share|divide)\b/i.test(message)) {
      subtypeScores[TransactionType.GROUP_EXPENSE] += 0.2;
    }

    // Find highest score
    let maxType = TransactionType.EXPENSE; // default
    let maxScore = 0;

    for (const [type, score] of Object.entries(subtypeScores)) {
      if (score > maxScore) {
        maxScore = score;
        maxType = type as TransactionType;
      }
    }

    // If no clear subtype, default to EXPENSE
    if (maxScore < 0.2) {
      return { type: TransactionType.EXPENSE, confidence: 0.5 };
    }

    const confidence = Math.min(1.0, maxScore);

    this.logger.log(
      `Detected transaction subtype: ${maxType} with confidence ${confidence.toFixed(2)}`,
    );

    return { type: maxType, confidence };
  }

  suggestNextActions(intent: MessageIntent, parsedData?: Partial<ParsedMessageDto>): string[] {
    const suggestions: string[] = [];

    switch (intent) {
      case MessageIntent.CREATE_TRANSACTION:
        if (!parsedData?.amount) {
          suggestions.push('How much was the amount?');
        }
        if (!parsedData?.description) {
          suggestions.push('What was it for?');
        }
        if (!parsedData?.hashtags || parsedData.hashtags.length === 0) {
          suggestions.push('Would you like to categorize it? (e.g., #Food, #Transport)');
        }
        break;

      case MessageIntent.QUERY:
        suggestions.push('Show transactions from last week');
        suggestions.push('What did I spend on food?');
        suggestions.push('Show all expenses above ₹1000');
        break;

      case MessageIntent.ANALYSIS:
        suggestions.push('Show spending trends for this month');
        suggestions.push('Compare spending with last month');
        suggestions.push('Analyze my food expenses');
        break;

      case MessageIntent.GROUP_OPERATION:
        suggestions.push('Show group balances');
        suggestions.push('Settle up with @username');
        suggestions.push('Show group expenses for @GroupName');
        break;

      case MessageIntent.HELP:
        suggestions.push('How do I add an expense?');
        suggestions.push('How do I split a bill?');
        suggestions.push('What can you help me with?');
        break;

      default:
        suggestions.push('Add an expense');
        suggestions.push('Show recent transactions');
        suggestions.push('Analyze my spending');
    }

    return suggestions.slice(0, 3); // Return top 3 suggestions
  }
}
