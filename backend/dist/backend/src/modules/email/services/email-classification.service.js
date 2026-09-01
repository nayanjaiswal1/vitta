"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var EmailClassificationService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailClassificationService = exports.EmailClassification = void 0;
const common_1 = require("@nestjs/common");
var EmailClassification;
(function (EmailClassification) {
    EmailClassification["BANK_TRANSACTION"] = "BANK_TRANSACTION";
    EmailClassification["MERCHANT_ORDER"] = "MERCHANT_ORDER";
    EmailClassification["IGNORE"] = "IGNORE";
})(EmailClassification || (exports.EmailClassification = EmailClassification = {}));
let EmailClassificationService = EmailClassificationService_1 = class EmailClassificationService {
    constructor() {
        this.logger = new common_1.Logger(EmailClassificationService_1.name);
    }
    classify(from, subject, body) {
        if (this.isBankTransaction(from, subject, body)) {
            return EmailClassification.BANK_TRANSACTION;
        }
        if (this.isMerchantOrder(from, subject, body)) {
            return EmailClassification.MERCHANT_ORDER;
        }
        return EmailClassification.IGNORE;
    }
    isBankTransaction(from, subject, body) {
        const fromLower = from.toLowerCase();
        const subjectLower = subject.toLowerCase();
        const bodyLower = body.toLowerCase();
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
        const hasKeyword = keywords.some((k) => subjectLower.includes(k) || bodyLower.includes(k));
        return isDomain && hasKeyword;
    }
    isMerchantOrder(from, subject, _body) {
        const fromLower = from.toLowerCase();
        const subjectLower = subject.toLowerCase();
        const merchants = [
            'amazon.com',
            'ebay.com',
            'walmart.com',
            'target.com',
            'bestbuy.com',
            'apple.com',
        ];
        const isDomain = merchants.some((d) => fromLower.includes(d));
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
    async parseBankTransaction(from, subject, body) {
        try {
            const amount = this.extractAmount(body) || this.extractAmount(subject);
            if (!amount) {
                this.logger.debug(`No amount found in email from ${from}`);
                return null;
            }
            const date = this.extractDate(body) || this.extractDate(subject) || new Date();
            const merchant = this.extractMerchant(body) || this.extractMerchant(subject);
            const description = merchant || this.extractDescription(subject, body) || 'Email transaction';
            const type = this.determineType(subject, body);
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
        }
        catch (error) {
            this.logger.error(`Failed to parse bank transaction: ${error.message}`);
            return null;
        }
    }
    async parseMerchantOrder(_from, _subject, body) {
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
        }
        catch (error) {
            this.logger.error(`Failed to parse merchant order: ${error.message}`);
            return null;
        }
    }
    extractAmount(text) {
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
    extractCurrency(text) {
        const currencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD'];
        for (const currency of currencies) {
            if (text.includes(currency)) {
                return currency;
            }
        }
        return null;
    }
    extractDate(text) {
        const patterns = [
            /(\d{1,2}\/\d{1,2}\/\d{4})/,
            /(\d{4}-\d{2}-\d{2})/,
            /(\w+ \d{1,2}, \d{4})/,
        ];
        for (const pattern of patterns) {
            const match = text.match(pattern);
            if (match) {
                const parsed = new Date(match[1]);
                if (!isNaN(parsed.getTime()))
                    return parsed;
            }
        }
        return null;
    }
    extractMerchant(text) {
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
    extractDescription(subject, body) {
        let desc = subject
            .replace(/^(transaction alert|purchase notification|payment confirmation):/i, '')
            .trim();
        if (desc.length < 5) {
            const bodyLines = body.split('\n').slice(0, 5);
            desc = bodyLines.find((line) => line.length > 10 && line.length < 100) || desc;
        }
        return desc.substring(0, 200);
    }
    determineType(subject, body) {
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
        if (hasIncome && !hasExpense)
            return 'income';
        return 'expense';
    }
    calculateConfidence(amount, date, description, merchant) {
        let score = 0;
        if (amount > 0)
            score += 0.4;
        if (date && !isNaN(date.getTime()))
            score += 0.2;
        if (description && description.length > 5)
            score += 0.2;
        if (merchant)
            score += 0.2;
        return Math.min(score, 1.0);
    }
    extractOrderId(text) {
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
    extractItems(text) {
        const items = [];
        const lines = text.split('\n');
        for (const line of lines) {
            if (line.match(/\d+\s*x\s*.+/i)) {
                items.push(line.trim());
            }
        }
        return items.slice(0, 10);
    }
    extractTracking(text) {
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
};
exports.EmailClassificationService = EmailClassificationService;
exports.EmailClassificationService = EmailClassificationService = EmailClassificationService_1 = __decorate([
    (0, common_1.Injectable)()
], EmailClassificationService);
//# sourceMappingURL=email-classification.service.js.map