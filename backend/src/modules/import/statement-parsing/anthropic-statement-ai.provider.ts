import { Injectable } from '@nestjs/common';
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
    const parsed = JSON.parse(content);

    return {
      parserId: `ai-${this.name}`,
      parserVersion: '1.0.0',
      provider: this.name,
      transactions: this.mapTransactions(parsed.transactions),
      openingBalance:
        parsed.openingBalance === undefined ? undefined : Number(parsed.openingBalance),
      closingBalance:
        parsed.closingBalance === undefined ? undefined : Number(parsed.closingBalance),
      accountNumber: parsed.accountNumber,
      bankName: parsed.bankName,
      statementPeriod: parsed.statementPeriod,
      confidence: Number(parsed.confidence) || 75,
      coverage: document.expectedTransactionRows
        ? (parsed.transactions?.length || 0) / document.expectedTransactionRows
        : 1,
      parserNotes: Array.isArray(parsed.notes) ? parsed.notes : undefined,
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
