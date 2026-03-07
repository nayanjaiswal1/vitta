import { Injectable } from '@nestjs/common';
import { BankStatementRegexParserService } from '../bank-statement-regex-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import {
  NormalizedStatementDocument,
  StatementParserPluginResult,
} from './statement-parsing.types';

@Injectable()
export class RegexStatementParserPlugin implements StatementParserPlugin {
  readonly id = 'regex-core';
  readonly version = '1.0.0';

  constructor(private readonly regexParser: BankStatementRegexParserService) {}

  supports(document: NormalizedStatementDocument): number {
    if (!document.hasEmbeddedText) {
      return 20;
    }

    return document.tables?.length ? 72 : 65;
  }

  async parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult> {
    const result = await this.regexParser.parseStatement(document.extractedText, document.tables);
    const expectedRows = Math.max(document.expectedTransactionRows, result.transactions.length, 1);

    return {
      parserId: this.id,
      parserVersion: this.version,
      transactions: result.transactions,
      openingBalance: result.openingBalance,
      closingBalance: result.closingBalance,
      accountNumber: result.accountNumber,
      bankName: result.bankName,
      statementPeriod: result.statementPeriod,
      confidence: result.confidence,
      coverage: result.transactions.length / expectedRows,
      parserNotes: result.parserNotes,
    };
  }
}
