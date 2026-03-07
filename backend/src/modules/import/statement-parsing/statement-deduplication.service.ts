import { Injectable } from '@nestjs/common';
import { ParsedTransaction } from '../bank-statement-regex-parser.service';

@Injectable()
export class StatementDeduplicationService {
  deduplicate(transactions: ParsedTransaction[]): {
    transactions: ParsedTransaction[];
    duplicatesRemoved: number;
  } {
    const seen = new Set<string>();
    const deduped: ParsedTransaction[] = [];
    let duplicatesRemoved = 0;

    for (const transaction of transactions) {
      const signature = this.createSignature(transaction);
      if (seen.has(signature)) {
        duplicatesRemoved += 1;
        continue;
      }

      seen.add(signature);
      deduped.push(transaction);
    }

    return {
      transactions: deduped,
      duplicatesRemoved,
    };
  }

  private createSignature(transaction: ParsedTransaction): string {
    const normalizedDescription = transaction.description
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    return [
      transaction.date,
      normalizedDescription,
      transaction.amount.toFixed(2),
      transaction.type,
      transaction.balance?.toFixed(2) || '',
    ].join('|');
  }
}
