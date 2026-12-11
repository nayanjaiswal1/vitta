import { ITEM_ICON_VOCABULARY } from './dto/ai.dto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface GeminiExtractionResult {
  extractedData: {
    merchantName?: string;
    amount?: number;
    currency?: string;
    date?: string;
    category?: string;
    items?: Array<{ name: string; price: number; quantity?: number }>;
    total?: number;
    tax?: number;
    tip?: number;
    paymentMethod?: string;
  };
  confidence: number;
  processingTimeMs: number;
  tokensUsed?: number;
  cost: number;
}

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly apiKey: string;
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
  private readonly model = 'gemini-2.5-flash'; // Latest recommended model for document processing

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GEMINI_API_KEY');
  }

  /**
   * Check if Gemini is configured
   */
  isConfigured(): boolean {
    return !!this.apiKey;
  }

  /**
   * Process document using Gemini Vision API
   * Supports images (JPG, PNG, WEBP) and PDFs (up to 1000 pages, 50MB)
   */
  async processDocument(
    _filePath: string,
    fileBuffer: Buffer,
    mimeType: string,
  ): Promise<GeminiExtractionResult> {
    if (!this.isConfigured()) {
      throw new Error('Gemini API key is not configured');
    }

    const startTime = Date.now();

    try {
      // Convert buffer to base64
      const base64Data = fileBuffer.toString('base64');

      // Prepare the prompt for Gemini
      const prompt = this.buildExtractionPrompt();

      // Call Gemini API with appropriate method
      const response = await this.callGeminiAPI(base64Data, mimeType, prompt);

      const processingTimeMs = Date.now() - startTime;

      // Parse the response
      const responseData = response as {
        text?: string;
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const extractedData = this.parseGeminiResponse(responseData.text || '');

      // Calculate cost (Gemini 2.5 Flash pricing: input $0.15/1M tokens, output $0.60/1M tokens)
      const inputTokens = responseData.usageMetadata?.promptTokenCount || 0;
      const outputTokens = responseData.usageMetadata?.candidatesTokenCount || 0;
      const cost = (inputTokens / 1000000) * 0.15 + (outputTokens / 1000000) * 0.6;

      this.logger.log(
        `Gemini processing completed in ${processingTimeMs}ms. Tokens: ${inputTokens + outputTokens}, Cost: $${cost.toFixed(6)}`,
      );

      return {
        extractedData,
        confidence: this.calculateConfidence(extractedData),
        processingTimeMs,
        tokensUsed: inputTokens + outputTokens,
        cost,
      };
    } catch (error) {
      this.logger.error('Gemini document processing failed', error);
      throw new Error(`Gemini processing failed: ${error.message}`);
    }
  }

  /**
   * Call Gemini API with latest model (supports images and PDFs)
   */
  private async callGeminiAPI(
    base64Data: string,
    mimeType: string,
    prompt: string,
  ): Promise<unknown> {
    const url = `${this.baseUrl}/models/${this.model}:generateContent?key=${this.apiKey}`;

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
        temperature: 0.1, // Lower temperature for more consistent extraction
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 2048, // Increased for detailed document processing
        responseMimeType: 'application/json', // Request JSON response format
      },
    };

    try {
      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 60000, // Increased timeout for large documents/PDFs
      });

      if (!response.data.candidates || response.data.candidates.length === 0) {
        this.logger.error('No candidates in Gemini response', response.data);
        throw new Error(
          'No response from Gemini API - document may be too complex or content filtered',
        );
      }

      const candidate = response.data.candidates[0];

      // Check for content filtering or safety blocks
      if (candidate.finishReason === 'SAFETY') {
        throw new Error('Content was blocked by Gemini safety filters');
      }

      return {
        text: candidate.content.parts[0].text,
        usageMetadata: response.data.usageMetadata,
      };
    } catch (error) {
      if (error.response) {
        const errorData = error.response.data;
        this.logger.error('Gemini API error', {
          status: error.response.status,
          error: errorData,
        });

        // Handle specific error codes
        if (error.response.status === 400) {
          throw new Error(`Invalid request: ${errorData.error?.message || 'Bad request'}`);
        } else if (error.response.status === 403) {
          throw new Error('Gemini API key is invalid or access denied');
        } else if (error.response.status === 429) {
          throw new Error('Gemini API rate limit exceeded - please try again later');
        } else if (error.response.status === 413) {
          throw new Error('Document is too large - max 50MB or 1000 pages for PDFs');
        }

        throw new Error(`Gemini API error: ${errorData.error?.message || 'Unknown error'}`);
      }
      throw error;
    }
  }

  /**
   * Build extraction prompt for Gemini with structured output schema
   */
  private buildExtractionPrompt(): string {
    return `Extract transaction data from this receipt or financial document.

Analyze the document and extract:
- Merchant/vendor name (the shop as people know it)
- Location: store branch/area and city, if printed
- Transaction date (YYYY-MM-DD format)
- Total amount (numeric value)
- Currency code (USD, EUR, INR, GBP, etc.)
- Tax amount if present
- Tip amount if present
- Payment method if visible (cash, card, credit, debit, etc.)
- Transaction category (food_dining, groceries, transportation, shopping, utilities, entertainment, healthcare, education, travel, bills, other)
- Individual line items. For each: name (as printed); product (clean stable name: brand + product + size, e.g. "Amul Taaza Milk 1L"); price = the line TOTAL; quantity; unit (pack size like "1 L", "500 g"); icon (best match from: ${ITEM_ICON_VOCABULARY.join(', ')}); repeat ("regular" = bought again and again like groceries, toiletries, medicines; "once" = one-off like electronics, furniture, clothes; "charge" = tax, delivery, fee, tip)

Return a JSON object with this structure:
{
  "merchantName": "string or null",
  "location": "string or null",
  "date": "YYYY-MM-DD or null",
  "amount": number or null,
  "currency": "string or null",
  "tax": number or null,
  "tip": number or null,
  "total": number or null,
  "category": "string or null",
  "paymentMethod": "string or null",
  "items": [{"name": "string", "product": "string", "price": number, "quantity": number, "unit": "string or null", "icon": "string or null", "repeat": "regular | once | charge"}]
}

Use null for any field that cannot be determined. Be precise with numeric values.`;
  }

  /**
   * Parse Gemini response to extract structured data
   */
  private parseGeminiResponse(responseText: string): {
    merchantName: string | null;
    location?: string | null;
    amount: number | null;
    currency: string;
    date: string | null;
    category: string;
    items: Array<{ name: string; price: number; quantity?: number }>;
    total: number | null;
    subtotal: number | null;
    tax: number | null;
    tip: number | null;
    paymentMethod: string | null;
    confidence: number;
  } {
    try {
      // Remove markdown code blocks if present
      let cleanedText = responseText.trim();
      if (cleanedText.startsWith('```json')) {
        cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      } else if (cleanedText.startsWith('```')) {
        cleanedText = cleanedText.replace(/```\n?/g, '');
      }

      // Parse JSON
      const data = JSON.parse(cleanedText);

      // Normalize and validate the data
      const rawItems = Array.isArray(data.items) ? data.items : [];
      // product/unit/icon/repeat ride along; readLineItems (line-items.ts) validates them.
      const items: Array<{ name: string; price: number; quantity?: number }> = rawItems
        .map((item: unknown) => ({
          ...(item as Record<string, unknown>),
          name: ((item as Record<string, unknown>)?.name as string) || '',
          price: ((item as Record<string, unknown>)?.price as number) || 0,
          quantity: (item as Record<string, unknown>)?.quantity as number | undefined,
        }))
        .filter((item) => item.name && item.price > 0);
      const subtotal =
        this.parseAmount(data.subtotal) ||
        this.parseAmount(data.total) ||
        this.parseAmount(data.amount) ||
        null;
      return {
        merchantName: data.merchantName || null,
        location: typeof data.location === 'string' ? data.location : null,
        amount: this.parseAmount(data.amount || data.total),
        currency: data.currency || 'USD',
        date: this.parseDate(data.date),
        category: data.category || 'uncategorized',
        items,
        total: this.parseAmount(data.total || data.amount),
        subtotal,
        tax: this.parseAmount(data.tax),
        tip: this.parseAmount(data.tip),
        paymentMethod: data.paymentMethod || null,
        confidence: 0.8,
      };
    } catch (error) {
      this.logger.error('Failed to parse Gemini response', {
        error: error.message,
        response: responseText,
      });

      // Return empty data structure on parse failure
      return {
        merchantName: null,
        amount: null,
        currency: 'USD',
        date: null,
        category: 'uncategorized',
        items: [],
        total: null,
        subtotal: null,
        tax: null,
        tip: null,
        paymentMethod: null,
        confidence: 0,
      };
    }
  }

  /**
   * Parse amount to number
   */
  private parseAmount(value: unknown): number | null {
    if (value === null || value === undefined) return null;
    const parsed = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
    return isNaN(parsed) ? null : parsed;
  }

  /**
   * Parse and validate date
   */
  private parseDate(dateStr: string): string | null {
    if (!dateStr) return null;

    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return null;

      // Return in YYYY-MM-DD format
      return date.toISOString().split('T')[0];
    } catch {
      return null;
    }
  }

  /**
   * Calculate confidence score based on extracted data completeness
   */
  private calculateConfidence(data: {
    merchantName: string | null;
    amount: number | null;
    date: string | null;
    category: string;
    items: Array<{ name: string; price: number; quantity?: number }>;
    currency: string;
  }): number {
    let score = 0;
    const weights = {
      merchantName: 20,
      amount: 30,
      date: 20,
      category: 10,
      items: 15,
      currency: 5,
    };

    if (data.merchantName) score += weights.merchantName;
    if (data.amount) score += weights.amount;
    if (data.date) score += weights.date;
    if (data.category && data.category !== 'uncategorized') score += weights.category;
    if (data.items && data.items.length > 0) score += weights.items;
    if (data.currency) score += weights.currency;

    return score / 100; // Return as decimal (0-1)
  }
}
