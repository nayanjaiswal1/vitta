import { Injectable, Logger } from '@nestjs/common';

export interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'debit' | 'credit';
  balance?: number;
  reference?: string;
  category?: string;
  transactionType?: 'expense' | 'income' | 'transfer' | 'lend' | 'borrow';
}

export interface BankStatementParseResult {
  transactions: ParsedTransaction[];
  openingBalance?: number;
  closingBalance?: number;
  accountNumber?: string;
  bankName?: string;
  statementPeriod?: {
    from: string;
    to: string;
  };
  confidence: number;
  method: 'regex' | 'ai' | 'hybrid';
  parserNotes?: string[];
}

@Injectable()
export class BankStatementRegexParserService {
  private readonly logger = new Logger(BankStatementRegexParserService.name);

  /**
   * Parse bank statement using regex patterns
   * @param pdfText Raw text extracted from PDF
   * @param tables Optional table data from PDF
   * @returns Parsed statement data with confidence score
   */
  async parseStatement(pdfText: string, tables?: any[]): Promise<BankStatementParseResult> {
    const notes: string[] = [];

    // Extract account details
    const accountNumber = this.extractAccountNumber(pdfText);
    const bankName = this.detectBankName(pdfText);
    const statementPeriod = this.extractStatementPeriod(pdfText);
    const balances = this.extractBalances(pdfText);

    // Extract transactions
    const transactions = this.extractTransactions(pdfText, tables);

    if (transactions.length === 0) {
      notes.push('No transactions found using regex patterns');
    }

    // Calculate confidence score
    const confidence = this.calculateConfidence(
      transactions,
      accountNumber,
      bankName,
      statementPeriod,
      balances,
    );

    this.logger.log(
      `Regex parser extracted ${transactions.length} transactions with ${confidence}% confidence`,
    );

    return {
      transactions,
      openingBalance: balances.opening,
      closingBalance: balances.closing,
      accountNumber,
      bankName,
      statementPeriod,
      confidence,
      method: 'regex',
      parserNotes: notes.length > 0 ? notes : undefined,
    };
  }

  /**
   * Extract transactions from text using multiple regex patterns
   */
  private extractTransactions(text: string, tables?: any[]): ParsedTransaction[] {
    const transactions: ParsedTransaction[] = [];

    // Pattern 1: Standard format with date, description, debit/credit, balance
    // Example: 01/12/2024  Payment received  +1000.00  5000.00
    const pattern1 =
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\+\-]?\$?[\d,]+\.\d{2})(?:\s+([\d,]+\.\d{2}))?/g;

    let match;
    while ((match = pattern1.exec(text)) !== null) {
      const [, date, description, amount, balance] = match;

      const parsedAmount = this.parseAmount(amount);
      const type = parsedAmount >= 0 ? 'credit' : 'debit';

      transactions.push({
        date: this.normalizeDate(date),
        description: description.trim(),
        amount: Math.abs(parsedAmount),
        type,
        balance: balance ? this.parseAmount(balance) : undefined,
      });
    }

    // Pattern for rows with keywords like "reward", "cashback", "refund", "avl balance", "available"
    // Example: 01/12/2024  REWARD  500.00  or  01/12/2024  CASHBACK REWARD  100.00
    const rewardPattern =
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(REWARD|CASHBACK|REFUND|BONUS|REWARDS?|CASH\s*BACK)/gi;
    while ((match = rewardPattern.exec(text)) !== null) {
      const date = match[1];
      const keyword = match[2];

      // Look for amount after the keyword (within reasonable distance)
      const afterKeyword = text.slice(
        match.index + match[0].length,
        match.index + match[0].length + 50,
      );
      const amountMatch = afterKeyword.match(/([\d,]+\.\d{2})/);

      if (amountMatch) {
        transactions.push({
          date: this.normalizeDate(date),
          description: keyword.trim(),
          amount: this.parseAmount(amountMatch[1]),
          type: 'credit', // Rewards are credits
        });
      }
    }

    // Pattern for "avl balance" / "available balance" rows (running balance)
    // These are NOT transactions but metadata - we should capture the balance value
    // Example: 01/12/2024  TRANSACTION DESC  100.00  AVL BALANCE 5000.00
    const balancePattern =
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2})\s+(?:AVL|AVAILABLE)?\s*BALANCE\s+([\d,]+\.\d{2})/gi;
    while ((match = balancePattern.exec(text)) !== null) {
      const [, date, description, amount, balance] = match;

      // Check if this looks like a transaction (not just a balance reference)
      const descLower = description.toLowerCase();
      if (
        !descLower.includes('avl') &&
        !descLower.includes('available') &&
        !descLower.includes('balance')
      ) {
        const parsedAmount = this.parseAmount(amount);
        const type = parsedAmount >= 0 ? 'credit' : 'debit';

        // Check if this transaction already exists
        const exists = transactions.some(
          (t) =>
            t.date === this.normalizeDate(date) &&
            t.description.toLowerCase().includes(description.trim().toLowerCase().slice(0, 10)),
        );

        if (!exists) {
          transactions.push({
            date: this.normalizeDate(date),
            description: description.trim(),
            amount: Math.abs(parsedAmount),
            type,
            balance: this.parseAmount(balance),
          });
        }
      }
    }

    // Pattern 1.5: Indian bank format with separate Debit/Credit columns
    // Example: 01/12/2024  UPI-Payment  1000.00  -  5000.00
    const pattern1_5 =
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s+(.+?)\s+([\d,]+\.\d{2}|-)\s+([\d,]+\.\d{2}|-)\s+([\d,]+\.\d{2})/g;

    while ((match = pattern1_5.exec(text)) !== null) {
      const [, date, description, debit, credit, balance] = match;

      if (debit !== '-') {
        transactions.push({
          date: this.normalizeDate(date),
          description: description.trim(),
          amount: this.parseAmount(debit),
          type: 'debit',
          balance: this.parseAmount(balance),
        });
      }

      if (credit !== '-') {
        transactions.push({
          date: this.normalizeDate(date),
          description: description.trim(),
          amount: this.parseAmount(credit),
          type: 'credit',
          balance: this.parseAmount(balance),
        });
      }
    }

    // Pattern 2: Date followed by description on next line, then amounts
    // Example:
    // 01/12/2024
    // Payment received
    // Debit: 0.00    Credit: 1000.00    Balance: 5000.00
    const pattern2 =
      /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*\n\s*(.+?)\s*\n\s*(?:Debit|Dr)?[:\s]*([\d,]+\.\d{2})?\s*(?:Credit|Cr)?[:\s]*([\d,]+\.\d{2})?/gi;

    while ((match = pattern2.exec(text)) !== null) {
      const [, date, description, debit, credit] = match;

      if (debit && parseFloat(debit.replace(/,/g, '')) > 0) {
        transactions.push({
          date: this.normalizeDate(date),
          description: description.trim(),
          amount: this.parseAmount(debit),
          type: 'debit',
        });
      }

      if (credit && parseFloat(credit.replace(/,/g, '')) > 0) {
        transactions.push({
          date: this.normalizeDate(date),
          description: description.trim(),
          amount: this.parseAmount(credit),
          type: 'credit',
        });
      }
    }

    // Pattern 3: Compact format - date desc amount
    // Example: 01-Dec-24 ATM Withdrawal -500.00
    const pattern3 = /(\d{1,2}[\-\/]\w{3}[\-\/]\d{2,4})\s+(.+?)\s+([\+\-]\$?[\d,]+\.\d{2})/g;

    while ((match = pattern3.exec(text)) !== null) {
      const [, date, description, amount] = match;

      const parsedAmount = this.parseAmount(amount);
      const type = parsedAmount >= 0 ? 'credit' : 'debit';

      transactions.push({
        date: this.normalizeDate(date),
        description: description.trim(),
        amount: Math.abs(parsedAmount),
        type,
      });
    }

    // Pattern 4: From tables if available
    if (tables && tables.length > 0) {
      const tableTransactions = this.extractFromTables(tables);
      transactions.push(...tableTransactions);
    }

    // Remove duplicates based on date, description, and amount
    const uniqueTransactions = this.removeDuplicates(transactions);

    // Sort by date
    return this.sortByDate(uniqueTransactions);
  }

  /**
   * Extract transactions from table structures
   */
  private extractFromTables(tables: any[]): ParsedTransaction[] {
    const transactions: ParsedTransaction[] = [];

    for (const table of tables) {
      if (!table.data || table.data.length < 2) continue;

      // Find header row to identify columns
      const headerRow = table.data[0].cells;
      const dateColIndex = this.findColumnIndex(headerRow, ['date', 'trans date', 'posting date']);
      const descColIndex = this.findColumnIndex(headerRow, [
        'description',
        'particulars',
        'details',
        'narration',
      ]);
      const amountColIndex = this.findColumnIndex(headerRow, ['amount', 'withdrawal', 'deposit']);
      const debitColIndex = this.findColumnIndex(headerRow, ['debit', 'dr', 'withdrawal']);
      const creditColIndex = this.findColumnIndex(headerRow, ['credit', 'cr', 'deposit']);

      if (dateColIndex === -1 || descColIndex === -1) continue;

      // Process data rows
      for (let i = 1; i < table.data.length; i++) {
        const row = table.data[i].cells;

        const date = row[dateColIndex];
        const description = row[descColIndex];

        if (!date || !description) continue;

        // Single amount column
        if (amountColIndex !== -1) {
          const amount = this.parseAmount(row[amountColIndex]);
          if (amount !== 0) {
            transactions.push({
              date: this.normalizeDate(date),
              description: description.trim(),
              amount: Math.abs(amount),
              type: amount < 0 ? 'debit' : 'credit',
            });
          }
        }

        // Separate debit/credit columns
        if (debitColIndex !== -1 && row[debitColIndex]) {
          const amount = this.parseAmount(row[debitColIndex]);
          if (amount > 0) {
            transactions.push({
              date: this.normalizeDate(date),
              description: description.trim(),
              amount,
              type: 'debit',
            });
          }
        }

        if (creditColIndex !== -1 && row[creditColIndex]) {
          const amount = this.parseAmount(row[creditColIndex]);
          if (amount > 0) {
            transactions.push({
              date: this.normalizeDate(date),
              description: description.trim(),
              amount,
              type: 'credit',
            });
          }
        }
      }
    }

    return transactions;
  }

  /**
   * Find column index by matching header names
   */
  private findColumnIndex(headers: string[], keywords: string[]): number {
    for (let i = 0; i < headers.length; i++) {
      const header = headers[i].toLowerCase().trim();
      if (keywords.some((keyword) => header.includes(keyword))) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Extract account number from text
   */
  private extractAccountNumber(text: string): string | undefined {
    const patterns = [
      /Account\s*Number[:\s]+([A-Z0-9\-]+)/i,
      /A\/C\s*No[:\s]+([A-Z0-9\-]+)/i,
      /Account[:\s]+([A-Z0-9\-]{8,})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        // Mask for privacy (show last 4 digits)
        const accountNum = match[1];
        return accountNum.length > 4 ? '****' + accountNum.slice(-4) : accountNum;
      }
    }

    return undefined;
  }

  /**
   * Detect bank name from text
   */
  private detectBankName(text: string): string | undefined {
    const bankPatterns = [
      // Indian Banks
      /(?:HDFC Bank|HDFC|ICICI Bank|ICICI|State Bank of India|SBI|Axis Bank|Axis|Kotak Mahindra Bank|Kotak|IDFC First Bank|IDFC|Yes Bank|Bank of Baroda|BOB|Punjab National Bank|PNB|Canara Bank|Union Bank of India|Bank of India|BOI|Indian Bank|Central Bank of India|Indian Overseas Bank|IOB|UCO Bank|Bank of Maharashtra)/i,
      // US Banks
      /(?:JPMorgan Chase|Chase Bank|Chase|Bank of America|BofA|Wells Fargo|Citibank|Citi|Capital One|US Bank|PNC Bank|PNC|TD Bank|Truist|Goldman Sachs|Morgan Stanley)/i,
      // UK Banks
      /(?:Barclays|HSBC|Lloyds Banking LedgerGroup|Lloyds Bank|Lloyds|NatWest|Royal Bank of Scotland|RBS|Santander UK|Santander|Standard Chartered|Nationwide Building Society)/i,
      // European Banks
      /(?:Deutsche Bank|BNP Paribas|Credit Suisse|UBS|ING Bank|ING|Societe Generale|UniCredit|Commerzbank)/i,
      // Asian Banks
      /(?:DBS Bank|DBS|OCBC Bank|OCBC|UOB|United Overseas Bank|Maybank|CIMB Bank|Standard Chartered)/i,
    ];

    for (const pattern of bankPatterns) {
      const match = text.match(pattern);
      if (match) {
        return match[0];
      }
    }

    return undefined;
  }

  /**
   * Extract statement period (from and to dates)
   */
  private extractStatementPeriod(text: string): { from: string; to: string } | undefined {
    const periodPattern =
      /(?:Statement Period|Period)[:\s]+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})\s*(?:to|-)\s*(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i;
    const match = text.match(periodPattern);

    if (match) {
      return {
        from: this.normalizeDate(match[1]),
        to: this.normalizeDate(match[2]),
      };
    }

    return undefined;
  }

  /**
   * Extract opening and closing balances
   */
  private extractBalances(text: string): { opening?: number; closing?: number } {
    const openingPattern = /(?:Opening Balance|Previous Balance)[:\s]+([\d,]+\.\d{2})/i;
    const closingPattern =
      /(?:Closing Balance|Current Balance|Total Balance)[:\s]+([\d,]+\.\d{2})/i;

    const openingMatch = text.match(openingPattern);
    const closingMatch = text.match(closingPattern);

    return {
      opening: openingMatch ? this.parseAmount(openingMatch[1]) : undefined,
      closing: closingMatch ? this.parseAmount(closingMatch[1]) : undefined,
    };
  }

  /**
   * Parse amount string to number
   */
  private parseAmount(amountStr: string): number {
    // Remove currency symbols and commas
    const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
    return parseFloat(cleaned) || 0;
  }

  /**
   * Normalize date to YYYY-MM-DD format
   * Intelligently handles DD/MM vs MM/DD ambiguity
   * Supports multiple date formats
   */
  private normalizeDate(dateStr: string): string {
    if (!dateStr) return dateStr;

    const trimmedDate = dateStr.trim();

    // Try to parse various date formats
    const formats = [
      { regex: /(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/, order: 'YMD' }, // YYYY-MM-DD
      { regex: /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/, order: 'DMY' }, // DD/MM/YYYY or MM/DD/YYYY
      { regex: /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2})/, order: 'DMY' }, // DD/MM/YY
      { regex: /(\d{1,2})[\-\/](\w{3})[\-\/](\d{2,4})/, order: 'DMY_TEXT' }, // DD-MMM-YYYY or DD/MMM/YYYY
      { regex: /(\w{3})[\s,]+(\d{1,2})[\s,]+(\d{4})/, order: 'MDY_TEXT' }, // Jan 01, 2024 or January 1, 2024
      { regex: /(\d{1,2})[\s]+(\w{3})[\s]+(\d{4})/, order: 'DMY_TEXT2' }, // 01 Jan 2024
      { regex: /(\d{1,2})[\s]+(\w+)\s+(\d{4})/i, order: 'DMY_FULL_MONTH' }, // 01 January 2024
      { regex: /(\w+)\s+(\d{1,2}),?\s+(\d{4})/i, order: 'MDY_FULL_MONTH' }, // January 1, 2024
    ];

    // Month mappings
    const monthMap: { [key: string]: string } = {
      jan: '01',
      january: '01',
      feb: '02',
      february: '02',
      mar: '03',
      march: '03',
      apr: '04',
      april: '04',
      may: '05',
      jun: '06',
      june: '06',
      jul: '07',
      july: '07',
      aug: '08',
      august: '08',
      sep: '09',
      sept: '09',
      september: '09',
      oct: '10',
      october: '10',
      nov: '11',
      november: '11',
      dec: '12',
      december: '12',
    };

    for (const format of formats) {
      const match = trimmedDate.match(format.regex);
      if (match) {
        const [, part1, part2, part3] = match;

        // Handle month abbreviations and full month names
        if (
          format.order === 'DMY_TEXT' ||
          format.order === 'MDY_TEXT' ||
          format.order === 'DMY_TEXT2' ||
          format.order === 'DMY_FULL_MONTH' ||
          format.order === 'MDY_FULL_MONTH'
        ) {
          let month: string;
          let day: string;
          let year: string;

          if (format.order === 'MDY_TEXT' || format.order === 'MDY_FULL_MONTH') {
            // Month first: Jan 01, 2024 or January 1, 2024
            month = monthMap[part1.toLowerCase()] || monthMap[part1.toLowerCase().slice(0, 3)];
            day = part2.padStart(2, '0');
            year = part3.length === 2 ? `20${part3}` : part3;
          } else if (format.order === 'DMY_TEXT2' || format.order === 'DMY_FULL_MONTH') {
            // Day first: 01 Jan 2024 or 01 January 2024
            day = part1.padStart(2, '0');
            month = monthMap[part2.toLowerCase()] || monthMap[part2.toLowerCase().slice(0, 3)];
            year = part3.length === 2 ? `20${part3}` : part3;
          } else {
            // DD-MMM-YYYY format
            month = monthMap[part2.toLowerCase()] || monthMap[part2.toLowerCase().slice(0, 3)];
            day = part1.padStart(2, '0');
            year = part3.length === 2 ? `20${part3}` : part3;
          }

          if (month && day && year) {
            return `${year}-${month}-${day}`;
          }
        }

        // Handle YYYY-MM-DD
        if (format.order === 'YMD') {
          return `${part1}-${part2.padStart(2, '0')}-${part3.padStart(2, '0')}`;
        }

        // Handle DD/MM vs MM/DD ambiguity intelligently
        if (format.order === 'DMY') {
          const num1 = parseInt(part1);
          const num2 = parseInt(part2);

          let day: string;
          let month: string;

          // If first number > 12, it must be day
          if (num1 > 12) {
            day = part1.padStart(2, '0');
            month = part2.padStart(2, '0');
          }
          // If second number > 12, it must be day
          else if (num2 > 12) {
            day = part2.padStart(2, '0');
            month = part1.padStart(2, '0');
          }
          // Both <= 12: assume DD/MM (common in India, UK, Europe)
          // If you need MM/DD for US, change this logic or add a config parameter
          else {
            day = part1.padStart(2, '0');
            month = part2.padStart(2, '0');
          }

          const year = part3.length === 2 ? `20${part3}` : part3;
          return `${year}-${month}-${day}`;
        }
      }
    }

    // Fallback: try to use native Date parser
    try {
      const parsed = new Date(dateStr);
      if (!isNaN(parsed.getTime())) {
        const year = parsed.getFullYear();
        const month = String(parsed.getMonth() + 1).padStart(2, '0');
        const day = String(parsed.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }
    } catch (e) {
      // Ignore
    }

    return dateStr; // Return as-is if can't parse
  }

  /**
   * Remove duplicate transactions
   */
  private removeDuplicates(transactions: ParsedTransaction[]): ParsedTransaction[] {
    const seen = new Set<string>();
    return transactions.filter((txn) => {
      const key = `${txn.date}-${txn.description}-${txn.amount}-${txn.type}`;
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Sort transactions by date
   */
  private sortByDate(transactions: ParsedTransaction[]): ParsedTransaction[] {
    return transactions.sort((a, b) => {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }

  /**
   * Calculate confidence score based on extracted data quality
   */
  private calculateConfidence(
    transactions: ParsedTransaction[],
    accountNumber?: string,
    bankName?: string,
    statementPeriod?: any,
    balances?: any,
  ): number {
    let confidence = 0;

    // Transactions found (60%)
    if (transactions.length > 0) {
      confidence += 30;
      if (transactions.length > 5) confidence += 15;
      if (transactions.length > 20) confidence += 15;
    }

    // Account details (20%)
    if (accountNumber) confidence += 10;
    if (bankName) confidence += 10;

    // Statement period (10%)
    if (statementPeriod) confidence += 10;

    // Balances (10%)
    if (balances?.opening) confidence += 5;
    if (balances?.closing) confidence += 5;

    return Math.min(100, confidence);
  }
}
