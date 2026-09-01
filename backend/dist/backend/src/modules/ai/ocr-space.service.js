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
var OcrSpaceService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OcrSpaceService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = __importDefault(require("axios"));
const form_data_1 = __importDefault(require("form-data"));
let OcrSpaceService = OcrSpaceService_1 = class OcrSpaceService {
    constructor(configService) {
        this.configService = configService;
        this.logger = new common_1.Logger(OcrSpaceService_1.name);
        this.baseUrl = 'https://api.ocr.space/parse/image';
        this.apiKey = this.configService.get('OCR_SPACE_API_KEY') || 'K88886888888888';
    }
    isConfigured() {
        return true;
    }
    async processDocument(_filePath, fileBuffer, mimeType) {
        const startTime = Date.now();
        try {
            const ocrResult = await this.callOcrSpaceApi(fileBuffer, mimeType);
            const processingTimeMs = Date.now() - startTime;
            const rawText = this.extractText(ocrResult);
            const extractedData = this.parseTextToStructuredData(rawText);
            return {
                extractedData: {
                    ...extractedData,
                    rawText,
                },
                confidence: this.calculateConfidence(extractedData, ocrResult),
                processingTimeMs,
                tokensUsed: 0,
                cost: 0,
            };
        }
        catch (error) {
            this.logger.error('OCR.space document processing failed', error);
            throw new Error(`OCR.space processing failed: ${error.message}`);
        }
    }
    async callOcrSpaceApi(fileBuffer, mimeType) {
        const formData = new form_data_1.default();
        formData.append('file', fileBuffer, {
            filename: 'document.jpg',
            contentType: mimeType,
        });
        formData.append('apikey', this.apiKey);
        formData.append('language', 'eng');
        formData.append('isOverlayRequired', 'false');
        formData.append('detectOrientation', 'true');
        formData.append('scale', 'true');
        formData.append('OCREngine', '2');
        try {
            const response = await axios_1.default.post(this.baseUrl, formData, {
                headers: formData.getHeaders(),
                timeout: 30000,
            });
            if (!response.data.IsErroredOnProcessing) {
                return response.data;
            }
            else {
                throw new Error(response.data.ErrorMessage?.[0] || 'OCR processing error');
            }
        }
        catch (error) {
            if (error.response) {
                this.logger.error('OCR.space API error', error.response.data);
                throw new Error(`OCR.space API error: ${error.response.data.ErrorMessage || 'Unknown error'}`);
            }
            throw error;
        }
    }
    extractText(ocrResult) {
        if (!ocrResult.ParsedResults || ocrResult.ParsedResults.length === 0) {
            return '';
        }
        return ocrResult.ParsedResults.map((result) => result.ParsedText)
            .join('\n')
            .trim();
    }
    parseTextToStructuredData(text) {
        const data = {
            merchantName: null,
            amount: null,
            currency: 'USD',
            date: null,
            category: 'uncategorized',
            items: [],
            total: null,
            tax: null,
            tip: null,
            paymentMethod: null,
        };
        if (!text)
            return data;
        const lines = text
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean);
        data.merchantName = this.extractMerchantName(lines);
        data.date = this.extractDate(text);
        const amounts = this.extractAmounts(text);
        if (amounts.total !== null)
            data.total = amounts.total;
        if (amounts.amount !== null)
            data.amount = amounts.amount;
        if (amounts.tax !== null)
            data.tax = amounts.tax;
        if (amounts.tip !== null)
            data.tip = amounts.tip;
        if (data.amount === null && data.total !== null) {
            data.amount = data.total;
        }
        data.currency = this.extractCurrency(text);
        data.category = this.extractCategory(text, data.merchantName);
        data.paymentMethod = this.extractPaymentMethod(text);
        data.items = this.extractLineItems(lines);
        return data;
    }
    extractMerchantName(lines) {
        if (lines.length === 0)
            return null;
        const firstLine = lines[0];
        const cleanedName = firstLine.replace(/RECEIPT|INVOICE|TAX INVOICE|BILL/gi, '').trim();
        return cleanedName.length > 0 ? cleanedName : null;
    }
    extractDate(text) {
        const datePatterns = [
            /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/,
            /(\d{4}[-/]\d{1,2}[-/]\d{1,2})/,
            /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/i,
            /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/i,
        ];
        for (const pattern of datePatterns) {
            const match = text.match(pattern);
            if (match) {
                try {
                    const date = new Date(match[0]);
                    if (!isNaN(date.getTime())) {
                        return date.toISOString().split('T')[0];
                    }
                }
                catch {
                    continue;
                }
            }
        }
        return null;
    }
    extractAmounts(text) {
        const result = {
            amount: null,
            total: null,
            tax: null,
            tip: null,
        };
        const totalMatch = text.match(/total[:\s]*\$?\s*([\d,]+\.?\d*)/i);
        if (totalMatch) {
            result.total = this.parseAmount(totalMatch[1]);
            result.amount = result.total;
        }
        const taxMatch = text.match(/tax[:\s]*\$?\s*([\d,]+\.?\d*)/i);
        if (taxMatch) {
            result.tax = this.parseAmount(taxMatch[1]);
        }
        const tipMatch = text.match(/tip[:\s]*\$?\s*([\d,]+\.?\d*)/i);
        if (tipMatch) {
            result.tip = this.parseAmount(tipMatch[1]);
        }
        if (result.total === null) {
            const amountMatch = text.match(/(?:amount|balance|total amount)[:\s]*\$?\s*([\d,]+\.?\d*)/i);
            if (amountMatch) {
                result.amount = this.parseAmount(amountMatch[1]);
                result.total = result.amount;
            }
        }
        if (result.amount === null) {
            const allNumbers = text.match(/\$?\s*([\d,]+\.\d{2})/g);
            if (allNumbers && allNumbers.length > 0) {
                const amounts = allNumbers.map((num) => this.parseAmount(num)).filter((n) => n !== null);
                if (amounts.length > 0) {
                    result.amount = Math.max(...amounts);
                    result.total = result.amount;
                }
            }
        }
        return result;
    }
    extractCurrency(text) {
        const currencySymbols = {
            $: 'USD',
            '€': 'EUR',
            '£': 'GBP',
            '₹': 'INR',
            '¥': 'JPY',
        };
        for (const [symbol, code] of Object.entries(currencySymbols)) {
            if (text.includes(symbol)) {
                return code;
            }
        }
        const codeMatch = text.match(/\b(USD|EUR|GBP|INR|JPY|CAD|AUD)\b/i);
        if (codeMatch) {
            return codeMatch[1].toUpperCase();
        }
        return 'USD';
    }
    extractCategory(text, merchantName) {
        const categoryKeywords = {
            food: ['restaurant', 'cafe', 'coffee', 'pizza', 'burger', 'food'],
            groceries: ['grocery', 'supermarket', 'market', 'walmart', 'target', 'kroger'],
            transportation: ['uber', 'lyft', 'taxi', 'gas', 'fuel', 'parking'],
            shopping: ['store', 'shop', 'retail', 'amazon', 'ebay'],
            health: ['pharmacy', 'hospital', 'clinic', 'medical', 'doctor'],
            entertainment: ['movie', 'cinema', 'theater', 'game', 'concert'],
        };
        const lowerText = (text + ' ' + (merchantName || '')).toLowerCase();
        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some((keyword) => lowerText.includes(keyword))) {
                return category;
            }
        }
        return 'uncategorized';
    }
    extractPaymentMethod(text) {
        const methods = ['visa', 'mastercard', 'amex', 'discover', 'cash', 'credit', 'debit'];
        const lowerText = text.toLowerCase();
        for (const method of methods) {
            if (lowerText.includes(method)) {
                return method.charAt(0).toUpperCase() + method.slice(1);
            }
        }
        return null;
    }
    extractLineItems(lines) {
        const items = [];
        const itemPattern = /^(.+?)\s+\$?\s*([\d,]+\.\d{2})$/;
        for (const line of lines) {
            const match = line.match(itemPattern);
            if (match) {
                const [, name, priceStr] = match;
                const price = this.parseAmount(priceStr);
                if (price !== null && name.length > 2) {
                    const lowerName = name.toLowerCase();
                    if (!lowerName.match(/total|subtotal|tax|tip|amount|balance/)) {
                        items.push({ name: name.trim(), price });
                    }
                }
            }
        }
        return items;
    }
    parseAmount(value) {
        if (!value)
            return null;
        const parsed = parseFloat(value.replace(/[^0-9.-]/g, ''));
        return isNaN(parsed) ? null : parsed;
    }
    calculateConfidence(data, _ocrResult) {
        let score = 0;
        if (data.merchantName)
            score += 20;
        if (data.amount)
            score += 30;
        if (data.date)
            score += 20;
        if (data.items && data.items.length > 0)
            score += 15;
        if (data.category && data.category !== 'uncategorized')
            score += 10;
        if (data.currency)
            score += 5;
        return Math.min(score / 100, 0.95);
    }
};
exports.OcrSpaceService = OcrSpaceService;
exports.OcrSpaceService = OcrSpaceService = OcrSpaceService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], OcrSpaceService);
//# sourceMappingURL=ocr-space.service.js.map