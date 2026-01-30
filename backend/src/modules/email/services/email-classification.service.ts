import { Injectable, Logger } from '@nestjs/common';

export enum EmailClassification {
  BANK_TRANSACTION = 'BANK_TRANSACTION',
  MERCHANT_ORDER = 'MERCHANT_ORDER',
  IGNORE = 'IGNORE',
}

export interface ParsedTransaction {
  amount: number;
  currency: string;
  date: string;
  description: string;
  merchant?: string;
  type: 'income' | 'expense';
  confidence: number;
}

export interface ParsedOrder {
  orderId?: string;
  amount?: number;
  items?: string[];
  trackingNumber?: string;
}

@Injectable()
export class EmailClassificationService {
  private readonly logger = new Logger(EmailClassificationService.name);

  /**
   * Classify email type based on sender, subject, and body
   */
  classify(from: string, subject: string, body: string): EmailClassification {
    // Bank transaction patterns
    if (this.isBankTransaction(from, subject, body)) {
      return EmailClassification.BANK_TRANSACTION;
    }

    // Merchant order patterns
    if (this.isMerchantOrder(from, subject, body)) {
      return EmailClassification.MERCHANT_ORDER;
    }

    return EmailClassification.IGNORE;
  }

  /**
   * Check if email is a bank transaction notification
   */
  private isBankTransaction(from: string, subject: string, body: string): boolean {
    const fromLower = from.toLowerCase();
    const subjectLower = subject.toLowerCase();
    const bodyLower = body.toLowerCase();

    // Check if from known bank domains
    const bankDomains = [
      'chase.com',
      'bankofamerica.com',
      'wellsfargo.com',
      'citi.com',
      'usbank.com',
      'pnc.com',
      'capitalone.com',
      'discover.com',
      'americanexpress.com',
      'amex.com',
      'paypal.com',
      'venmo.com',
      'stripe.com',
    ];
    const isDomain = bankDomains.some((d) => fromLower.includes(d));

    // Check for transaction keywords
    const keywords = [
      'transaction alert',
      'purchase notification',
      'debit card purchase',
      'credit card purchase',
      'withdrawal',
      'deposit',
      'payment received',
      'payment sent',
      'account activity',
      'balance alert',
      'payment processed',
      'charge',
      'payment confirmation',
      'transfer',
      'you spent',
      'you received',
    ];
    const hasKeyword = keywords.some(
      (k) => subjectLower.includes(k) || bodyLower.includes(k),
    );

    return isDomain && hasKeyword;
  }

  /**
   * Check if email is a merchant order confirmation
   */
  private isMerchantOrder(from: string, subject: string, body: string): boolean {
    const fromLower = from.toLowerCase();
    const subjectLower = subject.toLowerCase();

    // Check if from known merchant domains
    const merchants = [
      'amazon.com',
      'ebay.com',
      'walmart.com',
      'target.com',
      'bestbuy.com',
      'apple.com',
    ];
    const isDomain = merchants.some((d) => fromLower.includes(d));

    // Check for order keywords
    const keywords = [
      'order confirmation',
      'your order',
      'shipment',
      'tracking',
      'order placed',
      'purchase confirmation',
    ];
    const hasKeyword = keywords.some((k) => subjectLower.includes(k));

    return isDomain && hasKeyword;
  }

  /**
   * Parse bank transaction from email content
   */
  async parseBankTransaction(
    from: string,
    subject: string,
    body: string,
  ): Promise<ParsedTransaction | null> {
    try {
      // Extract amount
      const amount = this.extractAmount(body) || this.extractAmount(subject);
      if (!amount) {
        this.logger.debug(`No amount found in email from ${from}`);
        return null;
      }

      // Extract date
      const date = this.extractDate(body) || this.extractDate(subject) || new Date();

      // Extract merchant/description
      const merchant = this.extractMerchant(body) || this.extractMerchant(subject);
      const description =
        merchant || this.extractDescription(subject, body) || 'Email transaction';

      // Determine transaction type
      const type = this.determineType(subject, body);

      // Calculate confidence
      const confidence = this.calculateConfidence(amount, date, description, merchant);

      return {
        amount,
        currency: this.extractCurrency(body) || 'USD',
        date: date.toISOString().split('T')[0],
        description,
        merchant,
        type,
        confidence,
      };
    } catch (error) {
      this.logger.error(`Failed to parse bank transaction: ${error.message}`);
      return null;
    }
  }

  /**
   * Parse merchant order from email content
   */
  async parseMerchantOrder(
    from: string,
    subject: string,
    body: string,
  ): Promise<ParsedOrder | null> {
    try {
      const orderId = this.extractOrderId(body);
      const amount = this.extractAmount(body);
      const items = this.extractItems(body);
      const trackingNumber = this.extractTracking(body);

      return {
        orderId,
        amount,
        items,
        trackingNumber,
      };
    } catch (error) {
      this.logger.error(`Failed to parse merchant order: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract amount from text using regex patterns
   */
  private extractAmount(text: string): number | null {
    // Patterns: $123.45, $1,234.56, USD 123.45, 123.45 USD
    const patterns = [
      /\$\s?([\d,]+\.\d{2})/,
      /USD\s?([\d,]+\.\d{2})/,
      /([\d,]+\.\d{2})\s?USD/,
      /amount:\s*\$?([\d,]+\.\d{2})/i,
      /total:\s*\$?([\d,]+\.\d{2})/i,
      /charged:\s*\$?([\d,]+\.\d{2})/i,
      /spent:\s*\$?([\d,]+\.\d{2})/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(amount) && amount > 0) {
          return amount;
        }
      }
    }

    return null;
  }

  /**
   * Extract currency from text
   */
  private extractCurrency(text: string): string | null {
    const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
    for (const currency of currencies) {
      if (text.includes(currency)) {
        return currency;
      }
    }
    return null;
  }

  /**
   * Extract date from text
   */
  private extractDate(text: string): Date | null {
    const patterns = [
      /(\d{1,2}\/\d{1,2}\/\d{4})/, // MM/DD/YYYY
      /(\d{4}-\d{2}-\d{2})/, // YYYY-MM-DD
      /(\w+ \d{1,2}, \d{4})/, // January 30, 2026
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const parsed = new Date(match[1]);
        if (!isNaN(parsed.getTime())) return parsed;
      }
    }

    return null;
  }

  /**
   * Extract merchant name from text
   */
  private extractMerchant(text: string): string | null {
    // Patterns: at MERCHANT, to MERCHANT, MERCHANT *1234
    const patterns = [
      /(?:at|to)\s+([A-Z][A-Za-z0-9\s&'-]+?)(?:\s+on|\s+for|\s*\$|\s*USD)/,
      /merchant:\s*([A-Za-z0-9\s&'-]+)/i,
      /([A-Z][A-Za-z0-9\s&'-]+?)\s*\*\d{4}/,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        const merchant = match[1].trim();
        if (merchant.length > 2 && merchant.length < 50) {
          return merchant;
        }
      }
    }

    return null;
  }

  /**
   * Extract description from subject and body
   */
  private extractDescription(subject: string, body: string): string {
    // Remove common prefixes
    let desc = subject
      .replace(/^(transaction alert|purchase notification|payment confirmation):/i, '')
      .trim();

    // If subject is too generic, try to extract from body
    if (desc.length < 5) {
      const bodyLines = body.split('\n').slice(0, 5);
      desc = bodyLines.find((line) => line.length > 10 && line.length < 100) || desc;
    }

    return desc.substring(0, 200); // Limit length
  }

  /**
   * Determine transaction type (income vs expense)
   */
  private determineType(subject: string, body: string): 'income' | 'expense' {
    const text = (subject + ' ' + body).toLowerCase();

    const incomeKeywords = [
      'deposit',
      'payment received',
      'refund',
      'credit',
      'received',
      'incoming',
    ];
    const expenseKeywords = [
      'purchase',
      'withdrawal',
      'debit',
      'payment sent',
      'charged',
      'spent',
      'paid',
    ];

    const hasIncome = incomeKeywords.some((k) => text.includes(k));
    const hasExpense = expenseKeywords.some((k) => text.includes(k));

    // If both or neither, default to expense (more common)
    if (hasIncome && !hasExpense) return 'income';
    return 'expense';
  }

  /**
   * Calculate confidence score (0-1)
   */
  private calculateConfidence(
    amount: number,
    date: Date,
    description: string,
    merchant?: string,
  ): number {
    let score = 0;

    // Amount found and valid
    if (amount > 0) score += 0.4;

    // Date found
    if (date && !isNaN(date.getTime())) score += 0.2;

    // Description exists and is meaningful
    if (description && description.length > 5) score += 0.2;

    // Merchant identified
    if (merchant) score += 0.2;

    return Math.min(score, 1.0);
  }

  /**
   * Extract order ID from text
   */
  private extractOrderId(text: string): string | null {
    const patterns = [
      /order\s*#?\s*:?\s*([A-Z0-9-]+)/i,
      /order\s+number:\s*([A-Z0-9-]+)/i,
      /order\s+id:\s*([A-Z0-9-]+)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return null;
  }

  /**
   * Extract items from order email
   */
  private extractItems(text: string): string[] {
    const items: string[] = [];
    const lines = text.split('\n');

    for (const line of lines) {
      // Look for lines that might contain item names
      if (line.match(/\d+\s*x\s*.+/i)) {
        items.push(line.trim());
      }
    }

    return items.slice(0, 10); // Limit to 10 items
  }

  /**
   * Extract tracking number from text
   */
  private extractTracking(text: string): string | null {
    const patterns = [
      /tracking\s*#?\s*:?\s*([A-Z0-9]+)/i,
      /tracking\s+number:\s*([A-Z0-9]+)/i,
      /shipment\s+id:\s*([A-Z0-9]+)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1].trim();
      }
    }

    return null;
  }
}
