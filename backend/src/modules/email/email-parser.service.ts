import { Injectable, Logger } from '@nestjs/common';
import { AiProviderService } from '@modules/ai/ai-provider.service';
import { decodeHTML } from 'entities';

export interface ParsedTransaction {
  description: string;
  amount: number;
  currency: string;
  date: string;
  type: 'income' | 'expense';
  category?: string;
  merchant?: string;
  confidence: number;
  metadata: {
    from: string;
    subject: string;
    extractedAt: string;
    source: 'email';
    orderNumber?: string;
    trackingNumber?: string;
  };
}

export interface ParsedOrder {
  orderNumber: string;
  merchant: string;
  totalAmount: number;
  orderDate: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
  }>;
  trackingNumber?: string;
  deliveryDate?: string;
  metadata: {
    from: string;
    subject: string;
    extractedAt: string;
  };
}

/** Tags that sit inside words and amounts (₹<b>500</b>); any other tag separates them. */
const INLINE_TAG = /^(a|abbr|b|em|font|i|small|span|strong|sub|sup|u)$/i;

/**
 * Drops tags, comments, scripts and styles. For matching and the AI, never rendered, so this isn't
 * a sanitizer. One pass, because a sender controls the input and could stall a backtracking regex.
 */
function stripTags(html: string): string {
  const tag = /<(?:\/?([a-z][a-z0-9]*)|[!?])/iy;
  let text = '';
  let at = 0;
  for (;;) {
    const lt = html.indexOf('<', at);
    if (lt === -1) return text + html.slice(at);
    text += html.slice(at, lt);
    tag.lastIndex = lt;
    const match = tag.exec(html);
    if (!match) {
      text += '<';
      at = lt + 1;
      continue;
    }
    const name = match[1];
    let from = lt;
    if (name && html[lt + 1] !== '/' && /^(script|style)$/i.test(name)) {
      const close = new RegExp(`</${name}`, 'gi');
      close.lastIndex = tag.lastIndex;
      from = close.exec(html)?.index ?? -1;
    }
    const end = html.startsWith('<!--', lt) ? '-->' : '>';
    const stop = from === -1 ? -1 : html.indexOf(end, from);
    if (stop === -1) return text;
    if (!name || !INLINE_TAG.test(name)) text += ' ';
    at = stop + end.length;
  }
}

@Injectable()
export class EmailParserService {
  private readonly logger = new Logger(EmailParserService.name);

  constructor(private readonly aiProviderService: AiProviderService) {}

  // Common e-commerce senders
  private readonly knownMerchants = [
    { domain: 'amazon.com', name: 'Amazon' },
    { domain: 'flipkart.com', name: 'Flipkart' },
    { domain: 'myntra.com', name: 'Myntra' },
    { domain: 'zomato.com', name: 'Zomato' },
    { domain: 'swiggy.com', name: 'Swiggy' },
    { domain: 'uber.com', name: 'Uber' },
    { domain: 'olacabs.com', name: 'Ola' },
    { domain: 'paytm.com', name: 'Paytm' },
    { domain: 'phonepe.com', name: 'PhonePe' },
    { domain: 'netflix.com', name: 'Netflix' },
    { domain: 'spotify.com', name: 'Spotify' },
  ];

  // constructor(private readonly aiService: AiService) {}

  /**
   * Parse email for transactions using AI and pattern matching
   */
  async parseTransactions(
    userId: string,
    from: string,
    subject: string,
    body: string,
    html: string,
  ): Promise<ParsedTransaction[]> {
    const transactions: ParsedTransaction[] = [];

    // Clean and extract text from HTML
    const cleanText = this.extractTextFromHtml(html || body);

    // Check if email contains transaction indicators
    if (!this.isTransactionEmail(subject, cleanText)) {
      return [];
    }

    // Try pattern-based extraction first (faster)
    const patternBasedTransactions = this.extractTransactionsByPattern(from, subject, cleanText);

    if (patternBasedTransactions.length > 0) {
      transactions.push(...patternBasedTransactions);
    } else {
      // Fall back to AI-powered extraction using user's configured provider
      try {
        const aiTransactions = await this.extractTransactionsWithAI(
          userId,
          from,
          subject,
          cleanText,
        );
        transactions.push(...aiTransactions);
      } catch (error) {
        this.logger.warn('AI extraction failed, using basic extraction', error);
      }
    }

    return transactions;
  }

  /**
   * Parse email for order information
   */
  async parseOrders(
    userId: string,
    from: string,
    subject: string,
    body: string,
    html: string,
  ): Promise<ParsedOrder[]> {
    const orders: ParsedOrder[] = [];

    const cleanText = this.extractTextFromHtml(html || body);

    if (!this.isOrderEmail(subject, cleanText)) {
      return [];
    }

    // Try pattern-based extraction
    const patternBasedOrders = this.extractOrdersByPattern(from, subject, cleanText);

    if (patternBasedOrders.length > 0) {
      orders.push(...patternBasedOrders);
    }

    return orders;
  }

  /**
   * Extract text from HTML email
   */
  private extractTextFromHtml(html: string): string {
    if (!html) return '';

    const text = stripTags(html);
    return decodeHTML(text).replace(/\s+/g, ' ').trim();
  }

  /**
   * Check if email contains transaction information
   */
  private isTransactionEmail(subject: string, body: string): boolean {
    const transactionKeywords = [
      'payment',
      'transaction',
      'charged',
      'paid',
      'receipt',
      'invoice',
      'bill',
      'statement',
      'purchase',
      'debit',
      'credit',
      'withdrawal',
      'deposit',
      'transferred',
      'spent',
    ];

    const text = (subject + ' ' + body).toLowerCase();
    return transactionKeywords.some((keyword) => text.includes(keyword));
  }

  /**
   * Check if an email looks like a bank/card e-statement notification (as opposed to a
   * single-transaction alert) — the caller still requires a PDF attachment before treating
   * it as one.
   */
  isStatementEmail(subject: string): boolean {
    const statementKeywords = [
      'e-statement',
      'estatement',
      'account statement',
      'card statement',
      'monthly statement',
      'statement for',
      'your statement',
      'statement of account',
    ];

    const text = subject.toLowerCase();
    return statementKeywords.some((keyword) => text.includes(keyword));
  }

  /**
   * Check if email contains order information
   */
  private isOrderEmail(subject: string, body: string): boolean {
    const orderKeywords = [
      'order confirmed',
      'order placed',
      'order #',
      'order number',
      'tracking number',
      'shipped',
      'delivery',
      'order details',
    ];

    const text = (subject + ' ' + body).toLowerCase();
    return orderKeywords.some((keyword) => text.includes(keyword));
  }

  /**
   * Extract transactions using pattern matching
   */
  private extractTransactionsByPattern(
    from: string,
    subject: string,
    body: string,
  ): ParsedTransaction[] {
    const transactions: ParsedTransaction[] = [];

    // Extract merchant name: prefer the merchant named in the body (e.g. "Info: AMAZON PAY")
    // over the sender, which for bank alert emails is just the bank itself.
    const merchant = this.extractMerchantFromBody(body) || this.extractMerchant(from);

    // Extract the amount tied to the transaction phrase itself (e.g. "transaction of INR 149.00").
    // Deliberately does NOT fall back to "every currency figure in the email" — a newsletter
    // mentioning a course price or a stock quote is not a transaction, and grabbing every amount
    // in the body was flooding the transactions table with false positives from non-transactional
    // mail. An email with no anchored amount falls through to AI extraction instead (see
    // parseTransactions), which is better equipped to judge ambiguous cases.
    const primary = this.extractPrimaryAmount(body);

    if (primary === null) {
      return transactions;
    }

    const dates = this.extractDates(body);
    const type = this.determineTransactionType(subject, body);

    transactions.push({
      description: subject.substring(0, 200),
      amount: Math.abs(primary.amount),
      currency: primary.currency,
      date: dates[0] || new Date().toISOString().split('T')[0],
      type,
      merchant,
      confidence: 0.7,
      metadata: {
        from,
        subject,
        extractedAt: new Date().toISOString(),
        source: 'email',
      },
    });

    return transactions;
  }

  /**
   * Extract orders using pattern matching
   */
  private extractOrdersByPattern(from: string, subject: string, body: string): ParsedOrder[] {
    const orders: ParsedOrder[] = [];

    const merchant = this.extractMerchant(from);
    const orderNumber = this.extractOrderNumber(body);
    const trackingNumber = this.extractTrackingNumber(body);
    const amounts = this.extractAmounts(body);
    const dates = this.extractDates(body);

    if (orderNumber && amounts.length > 0) {
      orders.push({
        orderNumber,
        merchant,
        totalAmount: Math.max(...amounts),
        orderDate: dates[0] || new Date().toISOString().split('T')[0],
        items: [], // Would need more sophisticated parsing
        trackingNumber,
        metadata: {
          from,
          subject,
          extractedAt: new Date().toISOString(),
        },
      });
    }

    return orders;
  }

  /**
   * Extract merchant name from email sender
   */
  private extractMerchant(from: string): string {
    // Check known merchants
    for (const merchant of this.knownMerchants) {
      if (from.toLowerCase().includes(merchant.domain)) {
        return merchant.name;
      }
    }

    // Extract from email address
    const match = from.match(/<(.+?)@(.+?)>/);
    if (match) {
      const domain = match[2].split('.')[0];
      return domain.charAt(0).toUpperCase() + domain.slice(1);
    }

    return from.split('@')[0] || 'Unknown';
  }

  /**
   * Extract monetary amounts from text
   */
  private extractAmounts(text: string): number[] {
    const amounts: number[] = [];

    // Indian Rupee patterns
    const rupeePatterns = [
      /₹\s*([\d,]+(?:\.\d{2})?)/g,
      /INR\s*([\d,]+(?:\.\d{2})?)/g,
      /Rs\.?\s*([\d,]+(?:\.\d{2})?)/g,
    ];

    // USD patterns
    const usdPatterns = [/\$\s*([\d,]+(?:\.\d{2})?)/g, /USD\s*([\d,]+(?:\.\d{2})?)/g];

    const allPatterns = [...rupeePatterns, ...usdPatterns];

    for (const pattern of allPatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        const amount = parseFloat(match[1].replace(/,/g, ''));
        if (!isNaN(amount) && amount > 0) {
          amounts.push(amount);
        }
      }
    }

    return amounts;
  }

  /**
   * Extract the single amount tied to the actual transaction (as opposed to incidental
   * figures like "available credit limit"), by anchoring on the verb/phrase next to it.
   * Covers bank transaction-alert wording: "transaction of", "spent", "charged", "debited
   * for/by", "paid", "purchase of", "credited with/by".
   *
   * The anchor phrase alone isn't enough to rule out third-party news copy — e.g. a market
   * digest saying "Canara Bank ... paid Rs 248.10 crore in annual interest ... to investors"
   * matches the same pattern without being the *user's* transaction. Real personal alerts
   * consistently address the reader directly ("your account", "your card") or show a masked
   * account/card number (xx4388, XXXX-7005); third-person news narration does neither, so
   * require one of those as a second, independent signal.
   */
  private extractPrimaryAmount(text: string): { amount: number; currency: string } | null {
    const pattern =
      /(?:transaction of|spent|charged|debited(?:\s+(?:for|by))?|paid|purchase of|credited(?:\s+(?:with|by))?)\s*(₹|INR|Rs\.?|USD|\$)\s*([\d,]+(?:\.\d{2})?)/i;

    const match = text.match(pattern);
    if (!match || match.index === undefined) return null;

    const amount = parseFloat(match[2].replace(/,/g, ''));
    if (isNaN(amount) || amount <= 0) return null;

    // Scoped to a window around the match, not the whole email: a long newsletter will
    // almost always contain "your" *somewhere* (nav chrome, an unrelated section, the
    // unsubscribe footer) even when the transaction phrase itself is third-person news
    // copy. Checking the whole body made this signal worthless in practice.
    const windowStart = Math.max(0, match.index - 150);
    const windowEnd = Math.min(text.length, match.index + match[0].length + 150);
    const window = text.slice(windowStart, windowEnd);

    const isAddressedToReader =
      /\byour\b|\byou'?ve\b|\bxx[-\s]?\d{2,4}\b|\bxxxx[-\s]?\d{2,4}\b|\*{2,}\d{4}\b/i.test(window);
    if (!isAddressedToReader) return null;

    const currency = /₹|INR|Rs\.?/i.test(match[1]) ? 'INR' : 'USD';
    return { amount, currency };
  }

  /**
   * Extract merchant name from body text, e.g. bank alert emails carry it as "Info: MERCHANT."
   */
  private extractMerchantFromBody(text: string): string | undefined {
    const match = text.match(/\bInfo:\s*([^.]+)/i);
    return match ? match[1].trim() : undefined;
  }

  /**
   * Extract dates from text
   */
  private extractDates(text: string): string[] {
    const dates: string[] = [];

    // Various date formats
    const datePatterns = [
      /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/g,
      /(\d{4}[-/]\d{1,2}[-/]\d{1,2})/g,
      /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
      // "Aug 29, 2026" — month name before day (ICICI and most Indian bank alert emails)
      /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/gi,
    ];

    // Sanity bound: a transaction-alert email is never dated far outside "recent". This guards
    // against the dash/slash pattern above matching an unrelated digit sequence — a reference
    // or invoice number fragment (e.g. "...-6447") gets read as a date and, via JS's two-digit-
    // year rule, lands decades away. A real date match elsewhere in the body should win instead
    // of that garbage value being used as-is.
    const now = new Date();
    const earliestPlausible = new Date(now.getFullYear() - 5, 0, 1);
    const latestPlausible = new Date(now.getFullYear() + 1, 11, 31);

    for (const pattern of datePatterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        try {
          const parsedDate = new Date(match[1]);
          if (
            !isNaN(parsedDate.getTime()) &&
            parsedDate >= earliestPlausible &&
            parsedDate <= latestPlausible
          ) {
            // Use local getters, not toISOString(): the string was parsed as local
            // wall-clock time, so converting to UTC can shift the calendar date by a
            // day in timezones ahead of UTC (e.g. IST).
            const y = parsedDate.getFullYear();
            const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
            const d = String(parsedDate.getDate()).padStart(2, '0');
            dates.push(`${y}-${m}-${d}`);
          }
        } catch (e) {
          // Invalid date, skip
        }
      }
    }

    return dates;
  }

  /**
   * Determine transaction type from context
   */
  private determineTransactionType(subject: string, body: string): 'income' | 'expense' {
    const text = (subject + ' ' + body).toLowerCase();

    const incomeKeywords = ['received', 'credited', 'refund', 'cashback', 'deposit'];
    const expenseKeywords = ['paid', 'debited', 'charged', 'purchase', 'withdrawal'];

    const hasIncome = incomeKeywords.some((keyword) => text.includes(keyword));
    const hasExpense = expenseKeywords.some((keyword) => text.includes(keyword));

    if (hasIncome && !hasExpense) return 'income';
    if (hasExpense && !hasIncome) return 'expense';

    // Default to expense for ambiguous cases
    return 'expense';
  }

  /**
   * Extract order number from text
   */
  private extractOrderNumber(text: string): string {
    const patterns = [
      /order\s*#?\s*:?\s*([A-Z0-9-]+)/i,
      /order\s*number\s*:?\s*([A-Z0-9-]+)/i,
      /order\s*id\s*:?\s*([A-Z0-9-]+)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return '';
  }

  /**
   * Extract tracking number from text
   */
  private extractTrackingNumber(text: string): string | undefined {
    const patterns = [
      /tracking\s*#?\s*:?\s*([A-Z0-9]+)/i,
      /tracking\s*number\s*:?\s*([A-Z0-9]+)/i,
      /tracking\s*id\s*:?\s*([A-Z0-9]+)/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) {
        return match[1];
      }
    }

    return undefined;
  }

  /**
   * Extract transactions using AI (user's configured provider: OpenAI/Ollama/etc)
   */
  private async extractTransactionsWithAI(
    userId: string,
    from: string,
    subject: string,
    body: string,
  ): Promise<ParsedTransaction[]> {
    try {
      // Use user's configured AI provider
      const aiResult = await this.aiProviderService.extractTransactionData(userId, {
        from,
        subject,
        body,
      });

      const transactions: ParsedTransaction[] = [];

      if (aiResult.transactions && Array.isArray(aiResult.transactions)) {
        for (const tx of aiResult.transactions) {
          transactions.push({
            description: tx.description || subject,
            amount: tx.amount,
            currency: tx.currency || 'INR',
            date: tx.date,
            type: tx.type || 'expense',
            merchant: tx.merchant,
            confidence: tx.confidence || 0.85,
            metadata: {
              from,
              subject,
              extractedAt: new Date().toISOString(),
              source: 'email',
            },
          });
        }
      }

      return transactions;
    } catch (error) {
      this.logger.error('AI extraction failed', error);
      return [];
    }
  }
}
