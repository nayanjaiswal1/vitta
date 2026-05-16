import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { ParsedTransaction } from '../bank-statement-regex-parser.service';
import { StatementAiProvider } from './statement-ai-provider.interface';
import {
  NormalizedStatementDocument,
  StatementAiExtractionResult,
} from './statement-parsing.types';

@Injectable()
export class AnthropicStatementAiProvider implements StatementAiProvider {
  readonly name = 'anthropic' as const;
  private readonly apiKey?: string;
  private readonly model: string;
  private readonly logger = new Logger(AnthropicStatementAiProvider.name);

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('ANTHROPIC_API_KEY');
    this.model = this.configService.get<string>(
      'ANTHROPIC_STATEMENT_MODEL',
      'claude-3-5-sonnet-latest',
    );
  }

  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  async extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult> {
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: this.model,
        max_tokens: 4096,
        temperature: 0.1,
        system:
          'Extract bank statement transactions into JSON with transactions, openingBalance, closingBalance, accountNumber, bankName, statementPeriod, confidence, and notes.',
        messages: [
          {
            role: 'user',
            content: document.extractedText.slice(0, 120000),
          },
        ],
      },
      {
        headers: {
          'x-api-key': this.apiKey!,
          'anthropic-version': '2023-06-01',
          'Content-Type': 'application/json',
        },
        timeout: 60000,
      },
    );

    const content = response.data.content?.[0]?.text || '{}';
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(content);
    } catch (error) {
      this.logger.error('Failed to parse AI response as JSON', error);
      throw new BadRequestException('Invalid JSON response from AI provider');
    }

    const parsedData = parsed as Record<string, unknown>;
    const transactions = parsedData.transactions as unknown[] | undefined;

    return {
      parserId: `ai-${this.name}`,
      parserVersion: '1.0.0',
      provider: this.name,
      transactions: this.mapTransactions(transactions),
      openingBalance:
        parsedData.openingBalance === undefined ? undefined : Number(parsedData.openingBalance),
      closingBalance:
        parsedData.closingBalance === undefined ? undefined : Number(parsedData.closingBalance),
      accountNumber: parsedData.accountNumberLast4 as string | undefined,
      bankName: parsedData.bankName as string | undefined,
      statementPeriod: parsedData.statementPeriod as { from: string; to: string } | undefined,
      confidence: Number(parsedData.confidence) || 75,
      coverage: document.expectedTransactionRows
        ? (transactions?.length || 0) / document.expectedTransactionRows
        : 1,
      parserNotes: Array.isArray(parsedData.notes) ? parsedData.notes : undefined,
      tokensUsed:
        (response.data.usage?.input_tokens || 0) + (response.data.usage?.output_tokens || 0),
    };
  }

  private mapTransactions(transactions: unknown): ParsedTransaction[] {
    if (!Array.isArray(transactions)) {
      return [];
    }

    return transactions.map((transaction: any) => ({
      date: transaction.date,
      description: transaction.description,
      amount: Math.abs(Number(transaction.amount) || 0),
      type: transaction.type === 'credit' ? 'credit' : 'debit',
      balance:
        transaction.balance === undefined ? undefined : Number(transaction.balance) || undefined,
      reference: transaction.reference,
      category: transaction.currency,
    }));
  }
}
