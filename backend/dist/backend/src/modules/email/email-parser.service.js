"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var EmailParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailParserService = void 0;
const common_1 = require("@nestjs/common");
const ai_provider_service_1 = require("../ai/ai-provider.service");
const cheerio = __importStar(require("cheerio"));
let EmailParserService = EmailParserService_1 = class EmailParserService {
    constructor(aiProviderService) {
        this.aiProviderService = aiProviderService;
        this.logger = new common_1.Logger(EmailParserService_1.name);
        this.knownMerchants = [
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
    }
    async parseTransactions(userId, from, subject, body, html) {
        const transactions = [];
        const cleanText = this.extractTextFromHtml(html || body);
        if (!this.isTransactionEmail(subject, cleanText)) {
            return [];
        }
        const patternBasedTransactions = this.extractTransactionsByPattern(from, subject, cleanText);
        if (patternBasedTransactions.length > 0) {
            transactions.push(...patternBasedTransactions);
        }
        else {
            try {
                const aiTransactions = await this.extractTransactionsWithAI(userId, from, subject, cleanText);
                transactions.push(...aiTransactions);
            }
            catch (error) {
                this.logger.warn('AI extraction failed, using basic extraction', error);
            }
        }
        return transactions;
    }
    async parseOrders(userId, from, subject, body, html) {
        const orders = [];
        const cleanText = this.extractTextFromHtml(html || body);
        if (!this.isOrderEmail(subject, cleanText)) {
            return [];
        }
        const patternBasedOrders = this.extractOrdersByPattern(from, subject, cleanText);
        if (patternBasedOrders.length > 0) {
            orders.push(...patternBasedOrders);
        }
        return orders;
    }
    extractTextFromHtml(html) {
        if (!html)
            return '';
        try {
            const $ = cheerio.load(html);
            $('script, style').remove();
            return $.text().replace(/\s+/g, ' ').trim();
        }
        catch (error) {
            return html;
        }
    }
    isTransactionEmail(subject, body) {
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
    isStatementEmail(subject) {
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
    isOrderEmail(subject, body) {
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
    extractTransactionsByPattern(from, subject, body) {
        const transactions = [];
        const merchant = this.extractMerchantFromBody(body) || this.extractMerchant(from);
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
    extractOrdersByPattern(from, subject, body) {
        const orders = [];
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
                items: [],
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
    extractMerchant(from) {
        for (const merchant of this.knownMerchants) {
            if (from.toLowerCase().includes(merchant.domain)) {
                return merchant.name;
            }
        }
        const match = from.match(/<(.+?)@(.+?)>/);
        if (match) {
            const domain = match[2].split('.')[0];
            return domain.charAt(0).toUpperCase() + domain.slice(1);
        }
        return from.split('@')[0] || 'Unknown';
    }
    extractAmounts(text) {
        const amounts = [];
        const rupeePatterns = [
            /₹\s*([\d,]+(?:\.\d{2})?)/g,
            /INR\s*([\d,]+(?:\.\d{2})?)/g,
            /Rs\.?\s*([\d,]+(?:\.\d{2})?)/g,
        ];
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
    extractPrimaryAmount(text) {
        const pattern = /(?:transaction of|spent|charged|debited(?:\s+(?:for|by))?|paid|purchase of|credited(?:\s+(?:with|by))?)\s*(₹|INR|Rs\.?|USD|\$)\s*([\d,]+(?:\.\d{2})?)/i;
        const match = text.match(pattern);
        if (!match || match.index === undefined)
            return null;
        const amount = parseFloat(match[2].replace(/,/g, ''));
        if (isNaN(amount) || amount <= 0)
            return null;
        const windowStart = Math.max(0, match.index - 150);
        const windowEnd = Math.min(text.length, match.index + match[0].length + 150);
        const window = text.slice(windowStart, windowEnd);
        const isAddressedToReader = /\byour\b|\byou'?ve\b|\bxx[-\s]?\d{2,4}\b|\bxxxx[-\s]?\d{2,4}\b|\*{2,}\d{4}\b/i.test(window);
        if (!isAddressedToReader)
            return null;
        const currency = /₹|INR|Rs\.?/i.test(match[1]) ? 'INR' : 'USD';
        return { amount, currency };
    }
    extractMerchantFromBody(text) {
        const match = text.match(/\bInfo:\s*([^.]+)/i);
        return match ? match[1].trim() : undefined;
    }
    extractDates(text) {
        const dates = [];
        const datePatterns = [
            /(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/g,
            /(\d{4}[-/]\d{1,2}[-/]\d{1,2})/g,
            /(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})/gi,
            /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{2,4})/gi,
        ];
        const now = new Date();
        const earliestPlausible = new Date(now.getFullYear() - 5, 0, 1);
        const latestPlausible = new Date(now.getFullYear() + 1, 11, 31);
        for (const pattern of datePatterns) {
            let match;
            while ((match = pattern.exec(text)) !== null) {
                try {
                    const parsedDate = new Date(match[1]);
                    if (!isNaN(parsedDate.getTime()) &&
                        parsedDate >= earliestPlausible &&
                        parsedDate <= latestPlausible) {
                        const y = parsedDate.getFullYear();
                        const m = String(parsedDate.getMonth() + 1).padStart(2, '0');
                        const d = String(parsedDate.getDate()).padStart(2, '0');
                        dates.push(`${y}-${m}-${d}`);
                    }
                }
                catch (e) {
                }
            }
        }
        return dates;
    }
    determineTransactionType(subject, body) {
        const text = (subject + ' ' + body).toLowerCase();
        const incomeKeywords = ['received', 'credited', 'refund', 'cashback', 'deposit'];
        const expenseKeywords = ['paid', 'debited', 'charged', 'purchase', 'withdrawal'];
        const hasIncome = incomeKeywords.some((keyword) => text.includes(keyword));
        const hasExpense = expenseKeywords.some((keyword) => text.includes(keyword));
        if (hasIncome && !hasExpense)
            return 'income';
        if (hasExpense && !hasIncome)
            return 'expense';
        return 'expense';
    }
    extractOrderNumber(text) {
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
    extractTrackingNumber(text) {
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
    async extractTransactionsWithAI(userId, from, subject, body) {
        try {
            const aiResult = await this.aiProviderService.extractTransactionData(userId, {
                from,
                subject,
                body,
            });
            const transactions = [];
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
        }
        catch (error) {
            this.logger.error('AI extraction failed', error);
            return [];
        }
    }
};
exports.EmailParserService = EmailParserService;
exports.EmailParserService = EmailParserService = EmailParserService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [ai_provider_service_1.AiProviderService])
], EmailParserService);
//# sourceMappingURL=email-parser.service.js.map