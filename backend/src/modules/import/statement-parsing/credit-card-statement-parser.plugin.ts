import { Injectable } from '@nestjs/common';
import { CreditCardStatementParserService } from '../credit-card-statement-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import {
  NormalizedStatementDocument,
  StatementParserPluginResult,
} from './statement-parsing.types';

@Injectable()
export class CreditCardStatementParserPlugin implements StatementParserPlugin {
  readonly id = 'credit-card';
  readonly version = '1.0.0';

  constructor(private readonly creditCardParser: CreditCardStatementParserService) {}

  supports(document: NormalizedStatementDocument): number {
    if (!document.hasEmbeddedText) return 0;
    return this.creditCardParser.supportsScore(document.extractedText);
  }

  async parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult> {
    const result = this.creditCardParser.parseStatement(document.extractedText, document.tables);
    const expectedRows = Math.max(document.expectedTransactionRows, result.transactions.length, 1);

    return {
      parserId: this.id,
      parserVersion: this.version,
      transactions: result.transactions,
      // A credit-card statement has no "closing balance" in the bank-account sense; the
      // closest analog callers expect from this shared shape is the amount due at cycle end.
      closingBalance: result.totalAmountDue,
      accountNumber: result.cardNumber,
      bankName: result.issuer,
      statementPeriod: result.statementPeriod,
      confidence: result.confidence,
      coverage: result.transactions.length / expectedRows,
      parserNotes: result.parserNotes,
    };
  }
}
