"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var GeminiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.GeminiService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = __importDefault(require("axios"));
let GeminiService = GeminiService_1 = class GeminiService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(GeminiService_1.name);
        this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta';
        this.model = 'gemini-2.5-flash';
        this.apiKey = this.configService.get('GEMINI_API_KEY');
    }
    isConfigured() {
        return !!this.apiKey;
    }
    async processDocument(_filePath, fileBuffer, mimeType) {
        if (!this.isConfigured()) {
            throw new Error('Gemini API key is not configured');
        }
        const startTime = Date.now();
        try {
            const base64Data = fileBuffer.toString('base64');
            const prompt = this.buildExtractionPrompt();
            const response = await this.callGeminiAPI(base64Data, mimeType, prompt);
            const processingTimeMs = Date.now() - startTime;
            const responseData = response;
            const extractedData = this.parseGeminiResponse(responseData.text || '');
            const inputTokens = responseData.usageMetadata?.promptTokenCount || 0;
            const outputTokens = responseData.usageMetadata?.candidatesTokenCount || 0;
            const cost = (inputTokens / 1000000) * 0.15 + (outputTokens / 1000000) * 0.6;
            this.logger.log(`Gemini processing completed in ${processingTimeMs}ms. Tokens: ${inputTokens + outputTokens}, Cost: $${cost.toFixed(6)}`);
            return {
                extractedData,
                confidence: this.calculateConfidence(extractedData),
                processingTimeMs,
                tokensUsed: inputTokens + outputTokens,
                cost,
            };
        }
        catch (error) {
            this.logger.error('Gemini document processing failed', error);
            throw new Error(`Gemini processing failed: ${error.message}`);
        }
    }
    async callGeminiAPI(base64Data, mimeType, prompt) {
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
                temperature: 0.1,
                topK: 40,
                topP: 0.95,
                maxOutputTokens: 2048,
                responseMimeType: 'application/json',
            },
        };
        try {
            const response = await axios_1.default.post(url, payload, {
                headers: {
                    'Content-Type': 'application/json',
                },
                timeout: 60000,
            });
            if (!response.data.candidates || response.data.candidates.length === 0) {
                this.logger.error('No candidates in Gemini response', response.data);
                throw new Error('No response from Gemini API - document may be too complex or content filtered');
            }
            const candidate = response.data.candidates[0];
            if (candidate.finishReason === 'SAFETY') {
                throw new Error('Content was blocked by Gemini safety filters');
            }
            return {
                text: candidate.content.parts[0].text,
                usageMetadata: response.data.usageMetadata,
            };
        }
        catch (error) {
            if (error.response) {
                const errorData = error.response.data;
                this.logger.error('Gemini API error', {
                    status: error.response.status,
                    error: errorData,
                });
                if (error.response.status === 400) {
                    throw new Error(`Invalid request: ${errorData.error?.message || 'Bad request'}`);
                }
                else if (error.response.status === 403) {
                    throw new Error('Gemini API key is invalid or access denied');
                }
                else if (error.response.status === 429) {
                    throw new Error('Gemini API rate limit exceeded - please try again later');
                }
                else if (error.response.status === 413) {
                    throw new Error('Document is too large - max 50MB or 1000 pages for PDFs');
                }
                throw new Error(`Gemini API error: ${errorData.error?.message || 'Unknown error'}`);
            }
            throw error;
        }
    }
    buildExtractionPrompt() {
        return `Extract transaction data from this receipt or financial document.

Analyze the document and extract:
- Merchant/vendor name
- Transaction date (YYYY-MM-DD format)
- Total amount (numeric value)
- Currency code (USD, EUR, INR, GBP, etc.)
- Tax amount if present
- Tip amount if present
- Payment method if visible (cash, card, credit, debit, etc.)
- Transaction category (food_dining, groceries, transportation, shopping, utilities, entertainment, healthcare, education, travel, bills, other)
- Individual line items with name, price, and quantity

Return a JSON object with this structure:
{
  "merchantName": "string or null",
  "date": "YYYY-MM-DD or null",
  "amount": number or null,
  "currency": "string or null",
  "tax": number or null,
  "tip": number or null,
  "total": number or null,
  "category": "string or null",
  "paymentMethod": "string or null",
  "items": [{"name": "string", "price": number, "quantity": number}]
}

Use null for any field that cannot be determined. Be precise with numeric values.`;
    }
    parseGeminiResponse(responseText) {
        try {
            let cleanedText = responseText.trim();
            if (cleanedText.startsWith('```json')) {
                cleanedText = cleanedText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
            }
            else if (cleanedText.startsWith('```')) {
                cleanedText = cleanedText.replace(/```\n?/g, '');
            }
            const data = JSON.parse(cleanedText);
            const rawItems = Array.isArray(data.items) ? data.items : [];
            const items = rawItems
                .map((item) => ({
                name: item?.name || '',
                price: item?.price || 0,
                quantity: item?.quantity,
            }))
                .filter((item) => item.name && item.price > 0);
            const subtotal = this.parseAmount(data.subtotal) ||
                this.parseAmount(data.total) ||
                this.parseAmount(data.amount) ||
                null;
            return {
                merchantName: data.merchantName || null,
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
        }
        catch (error) {
            this.logger.error('Failed to parse Gemini response', {
                error: error.message,
                response: responseText,
            });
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
    parseAmount(value) {
        if (value === null || value === undefined)
            return null;
        const parsed = parseFloat(String(value).replace(/[^0-9.-]/g, ''));
        return isNaN(parsed) ? null : parsed;
    }
    parseDate(dateStr) {
        if (!dateStr)
            return null;
        try {
            const date = new Date(dateStr);
            if (isNaN(date.getTime()))
                return null;
            return date.toISOString().split('T')[0];
        }
        catch {
            return null;
        }
    }
    calculateConfidence(data) {
        let score = 0;
        const weights = {
            merchantName: 20,
            amount: 30,
            date: 20,
            category: 10,
            items: 15,
            currency: 5,
        };
        if (data.merchantName)
            score += weights.merchantName;
        if (data.amount)
            score += weights.amount;
        if (data.date)
            score += weights.date;
        if (data.category && data.category !== 'uncategorized')
            score += weights.category;
        if (data.items && data.items.length > 0)
            score += weights.items;
        if (data.currency)
            score += weights.currency;
        return score / 100;
    }
};
exports.GeminiService = GeminiService;
exports.GeminiService = GeminiService = GeminiService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], GeminiService);
//# sourceMappingURL=gemini.service.js.map