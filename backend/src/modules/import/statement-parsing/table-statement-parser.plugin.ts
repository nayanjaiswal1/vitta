import { Injectable } from '@nestjs/common';
import { BankStatementRegexParserService } from '../bank-statement-regex-parser.service';
import { StatementParserPlugin } from './statement-parser-plugin.interface';
import {
  NormalizedStatementDocument,
  StatementParserPluginResult,
} from './statement-parsing.types';

@Injectable()
export class TableStatementParserPlugin implements StatementParserPlugin {
  readonly id = 'table-layout';
  readonly version = '1.0.0';

  constructor(private readonly regexParser: BankStatementRegexParserService) {}

  supports(document: NormalizedStatementDocument): number {
    return document.tables?.length ? 85 : 10;
  }

  async parse(document: NormalizedStatementDocument): Promise<StatementParserPluginResult> {
    const result = await this.regexParser.parseStatement(document.extractedText, document.tables);
    const notes = [...(result.parserNotes || [])];

    if (!document.tables?.length) {
      notes.push('No tables found for table-layout parser.');
    }

    return {
      parserId: this.id,
      parserVersion: this.version,
      transactions: result.transactions,
      openingBalance: result.openingBalance,
      closingBalance: result.closingBalance,
      accountNumber: result.accountNumber,
      bankName: result.bankName,
      statementPeriod: result.statementPeriod,
      confidence: Math.min(100, result.confidence + (document.tables?.length ? 5 : 0)),
      coverage: result.transactions.length / Math.max(document.expectedTransactionRows, 1),
      parserNotes: notes,
    };
  }
}
