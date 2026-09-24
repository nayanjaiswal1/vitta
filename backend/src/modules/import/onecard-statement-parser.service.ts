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
import { CreditCardParseResult } from './credit-card-statement-parser.service';

const REPAYMENT_PATTERN = /\b(?:repay|paid\s*via|refund|reversal|cashback\s*credit)\b/i;

/** All-caps rail token the statement prints per row: POS, ECOM, TOKEN_ECOM, CONTACTLESS, ... */
const TRANSACTION_TYPE_PATTERN = /^[A-Z][A-Z_]*$/;
const NUMERIC_PATTERN = /^-?[\d,]+(\.\d+)?$/;

interface ClassifiedMiddleCells {
  category?: string;
  transactionRail?: string;
  location?: string;
  rewardPoints?: number;
}

/**
 * BOBCARD/OneCard statements print a wider transaction row than most issuers - merchant
 * category, rail (POS/ECOM/TOKEN_ECOM), a city for POS swipes, and reward points all sit
 * between the merchant name and the amount, in a variable number of columns row to row. The
 * generic CreditCardStatementParserService only kept description + amount; this parser is
 * scoped exclusively to this issuer's layout so it can extract every column without guessing
 * at column positions other issuers might use differently.
 */
@Injectable()
export class OneCardStatementParserService {
  private readonly logger = new Logger(OneCardStatementParserService.name);

  parseStatement(text: string, tables?: StatementTable[]): CreditCardParseResult {
    const notes: string[] = [];
    const cardNumber = extractCardNumber(text);
    const issuer = detectIssuer(text) || 'OneCard';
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
      `OneCard parser extracted ${transactions.length} transactions with ${confidence}% confidence`,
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

  /** Only claims documents that are unambiguously a OneCard/BOBCARD statement. */
  supportsScore(text: string): number {
    const isOneCard = /getonecard\.app|BOBCARD|\bOneCard\b/i.test(text);
    if (!isOneCard) return 0;

    let score = 60;
    if (/minimum\s*amount\s*due/i.test(text)) score += 15;
    if (/reward\s*points/i.test(text)) score += 15;
    if (/merchant\s*name/i.test(text)) score += 10;
    return Math.min(100, score);
  }

  private extractTransactions(tables: StatementTable[], seedYear: number): ParsedTransaction[] {
    const rawRows: Array<{
      dayMonth: DayMonth;
      description: string;
      amountStr: string;
      classified: ClassifiedMiddleCells;
    }> = [];

    for (const table of tables) {
      for (const row of table.data) {
        const cells = row.cells.map((c) => c.trim()).filter(Boolean);
        if (cells.length < 3) continue;

        const dayMonth = parseYearlessDate(cells[0]);
        if (!dayMonth) continue;

        const amountStr = cells[cells.length - 1];
        if (!/\d/.test(amountStr)) continue;

        rawRows.push({
          dayMonth,
          description: cells[1],
          amountStr,
          classified: this.classifyMiddleCells(cells),
        });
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
        category: row.classified.category,
        location: row.classified.location,
        rewardPoints: row.classified.rewardPoints,
        channel: row.classified.transactionRail,
        ...detectTransactionSubType(row.description),
      };
    });
  }

  /**
   * Everything between the merchant name and the amount - category, rail, city, points - in
   * a variable number of cells. Classifies each by shape rather than fixed position: the rail
   * is the one all-caps token, points is the one plain number, whatever comes before the rail
   * is category and whatever comes after is location.
   */
  private classifyMiddleCells(cells: string[]): ClassifiedMiddleCells {
    const middle = cells.slice(2, cells.length - 1);

    const railIndex = middle.findIndex((cell) => TRANSACTION_TYPE_PATTERN.test(cell));

    const categoryParts: string[] = [];
    const locationParts: string[] = [];
    let rewardPoints: number | undefined;

    middle.forEach((cell, index) => {
      if (index === railIndex) return;
      if (NUMERIC_PATTERN.test(cell)) {
        rewardPoints = parseAmount(cell);
        return;
      }
      if (railIndex === -1 || index < railIndex) {
        categoryParts.push(cell);
      } else {
        locationParts.push(cell);
      }
    });

    return {
      category: categoryParts.join(' ') || undefined,
      transactionRail: railIndex >= 0 ? middle[railIndex] : undefined,
      location: locationParts.join(' ') || undefined,
      rewardPoints,
    };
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
