import { Injectable, Logger } from '@nestjs/common';
import { StatementTable } from './pdf-table-extractor.util';
import { DayMonth, inferYears, parseYearlessDate } from './statement-date-utils';
import { detectTransactionSubType } from './statement-subtype-utils';
import { ParsedTransaction } from './bank-statement-regex-parser.service';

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
    const cardNumber = this.extractCardNumber(text);
    const issuer = this.detectIssuer(text);
    const statementPeriod = this.extractStatementPeriod(text);
    const totalAmountDue = this.extractLabeledAmount(text, /Total Amount Due/i);
    const minimumAmountDue = this.extractLabeledAmount(text, /Minimum Amount Due/i);
    const paymentDueDate = this.extractPaymentDueDate(text);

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
      const amount = Math.abs(this.parseAmount(row.amountStr));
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

  private extractCardNumber(text: string): string | undefined {
    const match = text.match(/Card\s*Number\s*[\r\n]*\s*([\dX]{4}[\dX\-]{6,20}[\dX]{4})/i);
    return match ? match[1] : undefined;
  }

  private detectIssuer(text: string): string | undefined {
    const match = text.match(
      /(?:BOBCARD|OneCard|HDFC Bank|ICICI Bank|SBI Card|Axis Bank|Kotak Mahindra Bank|American Express|Amex)/i,
    );
    return match ? match[0] : undefined;
  }

  private extractStatementPeriod(text: string): { from: string; to: string } | undefined {
    const match = text.match(
      /\((\d{1,2}\s+\w+\s+\d{4})\s*-\s*(\d{1,2}\s+\w+\s+\d{4})\)/,
    );
    if (!match) return undefined;

    const parse = (s: string) => {
      const d = new Date(s);
      return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
    };
    const from = parse(match[1]);
    const to = parse(match[2]);
    return from && to ? { from, to } : undefined;
  }

  private extractLabeledAmount(text: string, label: RegExp): number | undefined {
    const labelMatch = text.match(label);
    if (!labelMatch) return undefined;

    const after = text.slice(labelMatch.index! + labelMatch[0].length, labelMatch.index! + labelMatch[0].length + 60);
    const amountMatch = after.match(/([\d,]+\.\d{2})/);
    return amountMatch ? this.parseAmount(amountMatch[1]) : undefined;
  }

  private extractPaymentDueDate(text: string): string | undefined {
    const match = text.match(/Payment\s*Due\s*Date\s*[\r\n]*\s*(\d{1,2}\s+\w+\s+\d{4})/i);
    if (!match) return undefined;
    const d = new Date(match[1]);
    return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
  }

  private parseAmount(amountStr: string): number {
    const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
    return parseFloat(cleaned) || 0;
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
