import { Injectable } from '@nestjs/common';
import { OneCardStatementParserService } from '../onecard-statement-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import {
  NormalizedStatementDocument,
  StatementParserPluginResult,
} from './statement-parsing.types';

@Injectable()
export class OneCardStatementParserPlugin implements StatementParserPlugin {
  readonly id = 'onecard';
  readonly version = '1.0.0';

  constructor(private readonly oneCardParser: OneCardStatementParserService) {}

  supports(document: NormalizedStatementDocument): number {
    if (!document.hasEmbeddedText) return 0;
    return this.oneCardParser.supportsScore(document.extractedText);
  }

  async parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult> {
    const result = this.oneCardParser.parseStatement(document.extractedText, document.tables);
    const expectedRows = Math.max(document.expectedTransactionRows, result.transactions.length, 1);

    return {
      parserId: this.id,
      parserVersion: this.version,
      transactions: result.transactions,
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
