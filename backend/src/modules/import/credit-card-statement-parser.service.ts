import { Injectable, Logger } from '@nestjs/common';
import { StatementTable } from './pdf-table-extractor.util';
import { DayMonth, inferYears, parseYearlessDate } from './statement-date-utils';
import { detectTransactionSubType } from './statement-subtype-utils';
import { ParsedTransaction } from './bank-statement-regex-parser.service';
import {
  detectIssuer,
  extractCardNumber,
  extractLabeledAmount,
  extractPaymentDueDate,
  extractStatementPeriod,
  parseAmount,
} from './credit-card-statement-fields.util';

export interface CreditCardParseResult {
  transactions: ParsedTransaction[];
  cardNumber?: string;
  issuer?: string;
  statementPeriod?: { from: string; to: string };
  totalAmountDue?: number;
  minimumAmountDue?: number;
  paymentDueDate?: string;
  confidence: number;
  parserNotes?: string[];
}

const REPAYMENT_PATTERN = /\b(?:repay|paid\s*via|refund|reversal|cashback\s*credit)\b/i;

/**
 * Credit-card statements have no reliable column headers we can position-detect the way a
 * bank statement's debit/credit table does — the transaction section sits inside the same
 * reconstructed page blob as the summary box and legal footer, with no clean boundary. What
 * IS reliable across issuers: every real transaction row starts with a bare "DD Mon" date
 * (no year) and ends with the amount, so we filter on that shape directly instead of trying
 * to detect a header row.
 */
@Injectable()
export class CreditCardStatementParserService {
  private readonly logger = new Logger(CreditCardStatementParserService.name);

  parseStatement(text: string, tables?: StatementTable[]): CreditCardParseResult {
    const notes: string[] = [];
    const cardNumber = extractCardNumber(text);
    const issuer = detectIssuer(text);
    const statementPeriod = extractStatementPeriod(text);
    const totalAmountDue = extractLabeledAmount(text, /Total Amount Due/i);
    const minimumAmountDue = extractLabeledAmount(text, /Minimum Amount Due/i);
    const paymentDueDate = extractPaymentDueDate(text);

    const seedYear = statementPeriod
      ? parseInt(statementPeriod.from.slice(0, 4), 10)
      : new Date().getFullYear();

    const transactions = this.extractTransactions(tables || [], seedYear);
    if (transactions.length === 0) {
      notes.push('No transaction rows found (expects rows starting with a "DD Mon" date).');
    }

    const confidence = this.calculateConfidence(transactions, cardNumber, statementPeriod);

    this.logger.log(
      `Credit-card parser extracted ${transactions.length} transactions with ${confidence}% confidence`,
    );

    return {
      transactions,
      cardNumber,
      issuer,
      statementPeriod,
      totalAmountDue,
      minimumAmountDue,
      paymentDueDate,
      confidence,
      parserNotes: notes.length > 0 ? notes : undefined,
    };
  }

  /** True if this looks like a credit-card statement rather than a bank account statement. */
  supportsScore(text: string): number {
    let score = 0;
    if (/credit\s*card\s*(number|statement)/i.test(text)) score += 40;
    if (/minimum\s*amount\s*due/i.test(text)) score += 25;
    if (/payment\s*due\s*date/i.test(text)) score += 15;
    if (/total\s*amount\s*due/i.test(text)) score += 10;
    if (/\d{4}-?\d{2}XX-?XXXX-?\d{4}/i.test(text)) score += 20;
    return Math.min(100, score);
  }

  private extractTransactions(tables: StatementTable[], seedYear: number): ParsedTransaction[] {
    const rawRows: Array<{ dayMonth: DayMonth; description: string; amountStr: string }> = [];

    for (const table of tables) {
      for (const row of table.data) {
        const cells = row.cells.map((c) => c.trim()).filter(Boolean);
        if (cells.length < 3) continue;

        const dayMonth = parseYearlessDate(cells[0]);
        if (!dayMonth) continue;

        const amountStr = cells[cells.length - 1];
        if (!/\d/.test(amountStr)) continue;

        rawRows.push({ dayMonth, description: cells[1], amountStr });
      }
    }

    const inferredYears = inferYears(
      rawRows.map((r) => r.dayMonth),
      seedYear,
    );

    return rawRows.map((row, index) => {
      const year = inferredYears[index];
      const date = `${year}-${String(row.dayMonth.month).padStart(2, '0')}-${String(row.dayMonth.day).padStart(2, '0')}`;
      const amount = Math.abs(parseAmount(row.amountStr));
      const type: 'debit' | 'credit' = REPAYMENT_PATTERN.test(row.description) ? 'credit' : 'debit';

      return {
        date,
        description: row.description,
        amount,
        type,
        ...detectTransactionSubType(row.description),
      };
    });
  }

  private calculateConfidence(
    transactions: ParsedTransaction[],
    cardNumber?: string,
    statementPeriod?: { from: string; to: string },
  ): number {
    let confidence = 0;
    if (transactions.length > 0) {
      confidence += 40;
      if (transactions.length > 3) confidence += 15;
      if (transactions.length > 10) confidence += 15;
    }
    if (cardNumber) confidence += 15;
    if (statementPeriod) confidence += 15;
    return Math.min(100, confidence);
  }
}
