/**
 * CitationBuilder - Formats transaction data with citation markers for AI responses
 *
 * Used to ground AI responses in actual transaction data, preventing hallucinations
 * by including [N] citation markers that reference specific transactions.
 */

import { Transaction, TransactionType } from '@database/entities';

export interface Citation {
  index: number;
  transactionId: string;
}

export interface TransactionContext {
  id: string;
  date: string;
  description: string;
  amount: number;
  category?: string;
  type: TransactionType;
}

export class CitationBuilder {
  private sources: TransactionContext[] = [];

  /**
   * Add a transaction as a source for citations
   * @param transaction - The transaction to add
   * @returns The citation index [1, 2, 3, ...] for this source
   */
  addSource(transaction: Transaction): number {
    const context: TransactionContext = {
      id: transaction.id,
      date:
        transaction.date instanceof Date
          ? transaction.date.toISOString().split('T')[0]
          : String(transaction.date),
      description: transaction.description,
      amount: Number(transaction.amount),
      category: transaction.category?.name || 'Uncategorized',
      type: transaction.type,
    };

    // Check if this transaction is already added
    const existingIndex = this.sources.findIndex((s) => s.id === transaction.id);
    if (existingIndex >= 0) {
      return existingIndex + 1;
    }

    this.sources.push(context);
    return this.sources.length;
  }

  /**
   * Add multiple transactions as sources
   * @param transactions - Array of transactions to add
   * @returns Array of citation indices corresponding to each transaction
   */
  addSources(transactions: Transaction[]): number[] {
    return transactions.map((t) => this.addSource(t));
  }

  /**
   * Format all sources as context for AI prompt
   * Format: "[N] date | description | $amount | category" per line
   */
  formatContext(): string {
    if (this.sources.length === 0) {
      return '';
    }

    const lines = this.sources.map((source, index) => {
      const sign = source.type === TransactionType.INCOME ? '+' : '-';
      return `[${index + 1}] ${source.date} | ${source.description} | ${sign}$${source.amount.toFixed(2)} | ${source.category}`;
    });

    return lines.join('\n');
  }

  /**
   * Format sources for display (more readable format)
   */
  formatDisplay(): string {
    if (this.sources.length === 0) {
      return '';
    }

    const lines = this.sources.map((source, index) => {
      const sign = source.type === TransactionType.INCOME ? '+' : '-';
      return `[${index + 1}] ${source.description} - ${sign}$${source.amount.toFixed(2)} on ${source.date}`;
    });

    return lines.join('\n');
  }

  /**
   * Get all citations for frontend rendering
   * @returns Array of { id, transactionId }
   */
  getCitations(): Citation[] {
    return this.sources.map((source, index) => ({
      index: index + 1,
      transactionId: source.id,
    }));
  }

  /**
   * Get full citation data including transaction details
   */
  getCitationDetails(): TransactionContext[] {
    return [...this.sources];
  }

  /**
   * Get a specific source by citation index
   * @param index - Citation index (1-based)
   */
  getSourceByIndex(index: number): TransactionContext | undefined {
    return this.sources[index - 1];
  }

  /**
   * Clear all sources
   */
  clear(): void {
    this.sources = [];
  }

  /**
   * Check if there are any sources
   */
  hasSources(): boolean {
    return this.sources.length > 0;
  }

  /**
   * Get the count of sources
   */
  getSourceCount(): number {
    return this.sources.length;
  }

  /**
   * Generate instruction string for AI to cite sources
   */
  getCitationInstructions(): string {
    if (this.sources.length === 0) {
      return '';
    }

    return `When referencing specific transactions, use [N] citation markers (e.g., [1], [2]) to indicate which transaction you're referring to.`;
  }
}
