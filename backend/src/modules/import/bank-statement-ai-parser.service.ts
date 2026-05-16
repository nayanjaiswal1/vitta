import { Injectable, Logger } from '@nestjs/common';
import { GeminiService } from '../ai/gemini.service';
import { ParsedTransaction, BankStatementParseResult } from './bank-statement-regex-parser.service';
import * as fs from 'fs';
import axios from 'axios';

export interface AIParseOptions {
  filePath?: string;
  pdfText?: string;
  includeConfidence?: boolean;
}

@Injectable()
export class BankStatementAiParserService {
  private readonly logger = new Logger(BankStatementAiParserService.name);

  constructor(private readonly geminiService: GeminiService) {}

  /**
   * Check if AI parser is available
   */
  isAvailable(): boolean {
    return this.geminiService.isConfigured();
  }

  /**
   * Parse bank statement using Gemini AI
   * @param options Parse options (either filePath or pdfText required)
   * @returns Parsed statement data with AI confidence
   */
  async parseStatement(options: AIParseOptions): Promise<BankStatementParseResult> {
    const startTime = Date.now();

    if (!this.isAvailable()) {
      this.logger.warn('Gemini API not configured - AI parsing unavailable');
      return {
        transactions: [],
        confidence: 0,
        method: 'ai',
        parserNotes: ['AI parsing unavailable - Gemini API key not configured'],
      };
    }

    try {
      let result;

      if (options.pdfText) {
        // Parse extracted text
        result = await this.parseExtractedText(options.pdfText);
      } else if (options.filePath) {
        // Parse PDF file directly
        result = await this.parsePdfFile(options.filePath);
      } else {
        throw new Error('Either filePath or pdfText must be provided');
      }

      const processingTime = Date.now() - startTime;

      this.logger.log(
        `AI parser extracted ${result.transactions.length} transactions in ${processingTime}ms`,
      );

      return {
        ...result,
        method: 'ai',
      } as BankStatementParseResult;
    } catch (error) {
      this.logger.error(`AI parsing error: ${error.message}`, error.stack);

      // Return empty result instead of throwing to allow fallback to regex
      return {
        transactions: [],
        confidence: 0,
        method: 'ai',
        parserNotes: [`AI parsing failed: ${error.message}`],
      };
    }
  }

  /**
   * Parse PDF file using Gemini
   */
  private async parsePdfFile(filePath: string): Promise<Partial<BankStatementParseResult>> {
    const fileBuffer = fs.readFileSync(filePath);
    const mimeType = 'application/pdf';

    const prompt = this.buildExtractionPrompt();

    try {
      // Call Gemini API directly with schema-based extraction
      const response = await this.callGeminiWithSchema(fileBuffer, mimeType, prompt);

      // Normalize the response
      return this.normalizeAIResponse(response);
    } catch (error) {
      this.logger.error(`Failed to parse PDF file with Gemini: ${error.message}`);
      throw error;
    }
  }

  /**
   * Parse extracted text using Gemini
   */
  private async parseExtractedText(text: string): Promise<Partial<BankStatementParseResult>> {
    const prompt = this.buildExtractionPrompt();

    try {
      // Call Gemini API with text
      const response = await this.callGeminiWithText(text, prompt);

      // Normalize the response
      return this.normalizeAIResponse(response);
    } catch (error) {
      this.logger.error(`Failed to parse text with Gemini: ${error.message}`);
      throw error;
    }
  }

  /**
   * Call Gemini API with PDF file
   */
  private async callGeminiWithSchema(
    fileBuffer: Buffer,
    mimeType: string,
    prompt: string,
  ): Promise<any> {
    const apiKey = this.geminiService['apiKey'];
    const baseUrl = this.geminiService['baseUrl'];
    const model = this.geminiService['model'];

    const url = `${baseUrl}/models/${model}:generateContent?key=${apiKey}`;

    const base64Data = fileBuffer.toString('base64');

    const payload = {
      contents: [
        {
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1, // Lower temperature for consistent extraction
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192, // Large output for full statement
        responseMimeType: 'application/json', // JSON response
        responseSchema: this.getBankStatementSchema(),
      },
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 90000, // 90 seconds for complex documents
    });

    if (!response.data.candidates || response.data.candidates.length === 0) {
      throw new Error('No response from Gemini API');
    }

    const candidate = response.data.candidates[0];

    if (candidate.finishReason === 'SAFETY') {
      throw new Error('Content blocked by safety filters');
    }

    // Parse JSON response
    const text = candidate.content.parts[0].text;
    return JSON.parse(text);
  }

  /**
   * Call Gemini API with text only
   */
  private async callGeminiWithText(text: string, prompt: string): Promise<any> {
    const apiKey = this.geminiService['apiKey'];
    const baseUrl = this.geminiService['baseUrl'];
    const model = this.geminiService['model'];

    const url = `${baseUrl}/models/${model}:generateContent?key=${apiKey}`;

    const payload = {
      contents: [
        {
          parts: [
            {
              text: `Bank Statement Text:\n\n${text}\n\n${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
        responseSchema: this.getBankStatementSchema(),
      },
    };

    const response = await axios.post(url, payload, {
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 90000,
    });

    if (!response.data.candidates || response.data.candidates.length === 0) {
      throw new Error('No response from Gemini API');
    }

    const candidate = response.data.candidates[0];
    const responseText = candidate.content.parts[0].text;
    return JSON.parse(responseText);
  }

  /**
   * Build extraction prompt for AI
   */
  private buildExtractionPrompt(): string {
    return `You are a bank statement parser. Extract all transaction data from this bank statement document.

INSTRUCTIONS:
1. Extract ALL transactions with date, description, amount, and type (debit/credit)
2. Identify the opening balance and closing balance
3. Extract account number (mask it as ****1234 if visible)
4. Identify the bank name
5. Extract statement period (from date and to date)
6. For each transaction:
   - Date in YYYY-MM-DD format
   - Full description/narration
   - Amount as positive number
   - Type: "debit" for withdrawals/payments, "credit" for deposits/receipts
   - Balance after transaction (if available)
   - Reference number (if available)
   - Category: Intelligently categorize based on description (food_dining, groceries, transportation, shopping, utilities, entertainment, healthcare, education, travel, bills, salary, business, other)
   - Transaction Type: Determine if this is expense, income, transfer, lend, or borrow based on description keywords
     * Use "lend" if description contains: lent, loan given, advanced to, paid on behalf
     * Use "borrow" if description contains: borrowed, loan taken, loan from, received from
     * Use "transfer" if description contains: transfer, neft, imps, rtgs, upi, fund transfer
     * Use "income" for credits/deposits (salary, refunds, interest)
     * Use "expense" for debits/payments

7. Provide confidence score (0-100) for the extraction quality

IMPORTANT:
- Parse dates carefully (handle DD/MM/YYYY, MM/DD/YYYY, DD-MMM-YYYY formats)
- Separate debit and credit transactions correctly
- Include ALL transactions, even small ones
- Ensure amounts are numeric (remove currency symbols, commas)
- Handle multi-page statements
- If amounts are in two columns (debit/credit), create separate transactions
- Transactions should be chronologically ordered
- Categorize transactions intelligently based on merchant/description
- Detect transaction types accurately by analyzing description keywords

Return the data in JSON format according to the schema.`;
  }

  /**
   * Define JSON schema for bank statement extraction
   */
  private getBankStatementSchema(): any {
    return {
      type: 'object',
      properties: {
        accountNumber: {
          type: 'string',
          description: 'Masked account number (****1234)',
        },
        bankName: {
          type: 'string',
          description: 'Name of the bank',
        },
        statementPeriod: {
          type: 'object',
          properties: {
            from: { type: 'string', description: 'Start date (YYYY-MM-DD)' },
            to: { type: 'string', description: 'End date (YYYY-MM-DD)' },
          },
        },
        openingBalance: {
          type: 'number',
          description: 'Opening balance amount',
        },
        closingBalance: {
          type: 'number',
          description: 'Closing balance amount',
        },
        transactions: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              date: { type: 'string', description: 'Transaction date (YYYY-MM-DD)' },
              description: { type: 'string', description: 'Transaction description' },
              amount: { type: 'number', description: 'Transaction amount (positive number)' },
              type: { type: 'string', enum: ['debit', 'credit'], description: 'Transaction type' },
              balance: { type: 'number', description: 'Balance after transaction (optional)' },
              reference: { type: 'string', description: 'Reference/cheque number (optional)' },
              category: {
                type: 'string',
                enum: [
                  'food_dining',
                  'groceries',
                  'transportation',
                  'shopping',
                  'utilities',
                  'entertainment',
                  'healthcare',
                  'education',
                  'travel',
                  'bills',
                  'salary',
                  'business',
                  'other',
                ],
                description: 'Intelligent category based on description',
              },
              transactionType: {
                type: 'string',
                enum: ['expense', 'income', 'transfer', 'lend', 'borrow'],
                description: 'Detected transaction type based on keywords',
              },
            },
            required: ['date', 'description', 'amount', 'type'],
          },
        },
        confidence: {
          type: 'number',
          description: 'Confidence score for extraction (0-100)',
          minimum: 0,
          maximum: 100,
        },
        notes: {
          type: 'array',
          items: { type: 'string' },
          description: 'Parsing notes or warnings',
        },
      },
      required: ['transactions'],
    };
  }

  /**
   * Normalize AI response to match our format
   */
  private normalizeAIResponse(aiResult: any): Partial<BankStatementParseResult> {
    const data = aiResult.extractedData || aiResult;

    // Ensure transactions array exists
    const transactions: ParsedTransaction[] = (data.transactions || []).map((txn: any) => ({
      date: txn.date,
      description: txn.description || txn.narration || 'Unknown',
      amount: Math.abs(parseFloat(txn.amount) || 0),
      type: (txn.type || 'debit').toLowerCase(),
      balance: txn.balance ? parseFloat(txn.balance) : undefined,
      reference: txn.reference || txn.refNumber || undefined,
      category: txn.category || undefined,
      transactionType: txn.transactionType || undefined,
    }));

    // Extract period
    const statementPeriod = data.statementPeriod
      ? {
          from: data.statementPeriod.from || data.statementPeriod.fromDate,
          to: data.statementPeriod.to || data.statementPeriod.toDate,
        }
      : undefined;

    return {
      transactions,
      openingBalance: data.openingBalance ? parseFloat(data.openingBalance) : undefined,
      closingBalance: data.closingBalance ? parseFloat(data.closingBalance) : undefined,
      accountNumber: data.accountNumber, // TODO: accountNumber → accountNumber in ParseResult
      bankName: data.bankName,
      statementPeriod,
      confidence: data.confidence || 80,
      parserNotes: data.notes || undefined,
    };
  }

  /**
   * Validate and enhance extracted data
   */
  validateAndEnhance(result: Partial<BankStatementParseResult>): BankStatementParseResult {
    const notes: string[] = result.parserNotes || [];

    // Validate transactions
    const validTransactions = (result.transactions || []).filter((txn) => {
      if (!txn.date || !txn.description || txn.amount === undefined) {
        notes.push(`Invalid transaction skipped: ${JSON.stringify(txn)}`);
        return false;
      }
      return true;
    });

    // Check for balance consistency
    if (result.openingBalance && result.closingBalance && validTransactions.length > 0) {
      const calculatedBalance = this.calculateBalance(result.openingBalance, validTransactions);

      const balanceDiff = Math.abs(calculatedBalance - result.closingBalance);
      if (balanceDiff > 0.01) {
        notes.push(
          `Balance mismatch: calculated ${calculatedBalance.toFixed(2)}, expected ${result.closingBalance.toFixed(2)}`,
        );
        // Reduce confidence
        result.confidence = Math.max(50, (result.confidence || 75) - 20);
      }
    }

    // Sort transactions by date
    validTransactions.sort((a, b) => {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    return {
      transactions: validTransactions,
      openingBalance: result.openingBalance,
      closingBalance: result.closingBalance,
      accountNumber: result.accountNumber,
      bankName: result.bankName,
      statementPeriod: result.statementPeriod,
      confidence: result.confidence || 75,
      method: 'ai',
      parserNotes: notes.length > 0 ? notes : undefined,
    };
  }

  /**
   * Calculate closing balance from transactions
   */
  private calculateBalance(openingBalance: number, transactions: ParsedTransaction[]): number {
    let balance = openingBalance;

    for (const txn of transactions) {
      if (txn.type === 'credit') {
        balance += txn.amount;
      } else {
        balance -= txn.amount;
      }
    }

    return Math.round(balance * 100) / 100; // Round to 2 decimals
  }

  /**
   * Compare AI results with regex results for validation
   */
  compareWithRegexResults(
    aiResult: BankStatementParseResult,
    regexResult: BankStatementParseResult,
  ): { matchRate: number; differences: string[] } {
    const differences: string[] = [];

    // Compare transaction counts
    if (aiResult.transactions.length !== regexResult.transactions.length) {
      differences.push(
        `Transaction count mismatch: AI=${aiResult.transactions.length}, Regex=${regexResult.transactions.length}`,
      );
    }

    // Compare balances
    if (
      aiResult.openingBalance &&
      regexResult.openingBalance &&
      Math.abs(aiResult.openingBalance - regexResult.openingBalance) > 0.01
    ) {
      differences.push('Opening balance mismatch');
    }

    if (
      aiResult.closingBalance &&
      regexResult.closingBalance &&
      Math.abs(aiResult.closingBalance - regexResult.closingBalance) > 0.01
    ) {
      differences.push('Closing balance mismatch');
    }

    // Compare transactions (sample matching)
    const aiDates = new Set(aiResult.transactions.map((t) => t.date));
    const regexDates = new Set(regexResult.transactions.map((t) => t.date));
    const commonDates = new Set([...aiDates].filter((date) => regexDates.has(date)));

    const matchRate = commonDates.size / Math.max(aiDates.size, regexDates.size);

    if (matchRate < 0.8) {
      differences.push(`Low transaction date match rate: ${(matchRate * 100).toFixed(1)}%`);
    }

    return {
      matchRate: matchRate * 100,
      differences,
    };
  }
}
