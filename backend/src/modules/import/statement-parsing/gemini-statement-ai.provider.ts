import { Injectable } from '@nestjs/common';
import { BankStatementAiParserService } from '../bank-statement-ai-parser.service';
import { StatementAiProvider } from './statement-ai-provider.interface';
import {
  NormalizedStatementDocument,
  StatementAiExtractionResult,
} from './statement-parsing.types';

@Injectable()
export class GeminiStatementAiProvider implements StatementAiProvider {
  readonly name = 'gemini' as const;

  constructor(private readonly aiParser: BankStatementAiParserService) {}

  isAvailable(): boolean {
    return this.aiParser.isAvailable();
  }

  async extract(document: NormalizedStatementDocument): Promise<StatementAiExtractionResult> {
    const result = await this.aiParser.parseStatement({
      pdfText: document.extractedText,
      includeConfidence: true,
    });
    const validated = this.aiParser.validateAndEnhance(result);

    return {
      parserId: `ai-${this.name}`,
      parserVersion: '1.0.0',
      provider: this.name,
      transactions: validated.transactions,
      openingBalance: validated.openingBalance,
      closingBalance: validated.closingBalance,
      accountNumber: validated.accountNumber,
      bankName: validated.bankName,
      statementPeriod: validated.statementPeriod,
      confidence: validated.confidence,
      coverage: document.expectedTransactionRows
        ? validated.transactions.length / document.expectedTransactionRows
        : 1,
      parserNotes: validated.parserNotes,
    };
  }
}
