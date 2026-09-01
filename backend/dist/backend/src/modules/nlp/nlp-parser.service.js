"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var NlpParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.NlpParserService = void 0;
const common_1 = require("@nestjs/common");
const parsed_message_dto_1 = require("./dto/parsed-message.dto");
let NlpParserService = NlpParserService_1 = class NlpParserService {
    constructor() {
        this.logger = new common_1.Logger(NlpParserService_1.name);
        this.patterns = {
            mention: /@([a-zA-Z0-9_]+)/g,
            hashtag: /#([a-zA-Z0-9_]+)/g,
            amount: /(?:₹|Rs\.?|INR|USD|\$|EUR|€)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)|(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees?|dollars?|euros?)/gi,
            number: /\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b/g,
            splitEqual: /\b(split|divide|share)\s+(equally|equal|evenly)\b/i,
            splitCustom: /\b(split|divide)\s+(?:as|into)\s+(.+)/i,
            dateToday: /\b(today|tonight)\b/i,
            dateYesterday: /\byesterday\b/i,
            dateTomorrow: /\btomorrow\b/i,
            dateLastWeek: /\blast\s+week\b/i,
            dateLastMonth: /\blast\s+month\b/i,
            dateNextWeek: /\bnext\s+week\b/i,
            dateSpecific: /\bon\s+(\d{1,2})[-/](\d{1,2})(?:[-/](\d{2,4}))?\b/i,
            paid: /\b(paid|spent|expense|bought|purchased)\b/i,
            received: /\b(received|got|earned|income|credited)\b/i,
            transferred: /\b(transfer(?:red)?|moved|sent)\b/i,
            accountRef: /\b(?:from|in|using|via)\s+(my\s+)?([a-zA-Z\s]+(?:account|wallet|card|bank))\b/i,
        };
    }
    async parseMessage(message, userId) {
        this.logger.log(`Parsing message: "${message}" for user ${userId}`);
        const parsed = {
            originalMessage: message,
            intent: parsed_message_dto_1.MessageIntent.UNKNOWN,
            entities: [],
            confidence: 0.5,
            metadata: {},
        };
        const mentions = this.extractMentions(message);
        if (mentions.length > 0) {
            parsed.mentions = mentions.map((m) => m.value);
            parsed.entities.push(...mentions);
        }
        const hashtags = this.extractHashtags(message);
        if (hashtags.length > 0) {
            parsed.hashtags = hashtags.map((h) => h.value);
            parsed.entities.push(...hashtags);
        }
        const amountEntity = this.extractAmount(message);
        if (amountEntity) {
            parsed.amount = amountEntity.value.amount;
            parsed.currency = amountEntity.value.currency;
            parsed.entities.push(amountEntity);
        }
        const splitMethod = this.extractSplitMethod(message);
        if (splitMethod) {
            parsed.splitMethod = splitMethod.value;
            parsed.entities.push(splitMethod);
        }
        const dateEntity = this.extractDate(message);
        if (dateEntity) {
            parsed.date = dateEntity.value.date;
            parsed.dateExpression = dateEntity.value.expression;
            parsed.entities.push(dateEntity);
        }
        const accountRef = this.extractAccountReference(message);
        if (accountRef) {
            parsed.accountReference = accountRef.value;
            parsed.entities.push(accountRef);
        }
        parsed.transactionType = this.detectTransactionType(message);
        parsed.intent = this.classifyIntent(message, parsed);
        parsed.description = this.extractDescription(message, parsed);
        parsed.confidence = this.calculateConfidence(parsed);
        this.logger.log(`Parsed result: Intent=${parsed.intent}, Amount=${parsed.amount}, Mentions=${parsed.mentions?.length || 0}`);
        return parsed;
    }
    extractMentions(message) {
        const mentions = [];
        let match;
        const regex = new RegExp(this.patterns.mention);
        while ((match = regex.exec(message)) !== null) {
            mentions.push({
                type: 'mention',
                raw: match[0],
                value: match[1],
                position: { start: match.index, end: regex.lastIndex },
                confidence: 1.0,
            });
        }
        return mentions;
    }
    extractHashtags(message) {
        const hashtags = [];
        let match;
        const regex = new RegExp(this.patterns.hashtag);
        while ((match = regex.exec(message)) !== null) {
            hashtags.push({
                type: 'hashtag',
                raw: match[0],
                value: match[1],
                position: { start: match.index, end: regex.lastIndex },
                confidence: 1.0,
            });
        }
        return hashtags;
    }
    extractAmount(message) {
        let match;
        const amountRegex = new RegExp(this.patterns.amount);
        match = amountRegex.exec(message);
        if (match) {
            const amountStr = match[1] || match[2];
            const amount = parseFloat(amountStr.replace(/,/g, ''));
            let currency = 'INR';
            if (match[0].includes('₹') ||
                match[0].toLowerCase().includes('rs') ||
                match[0].toLowerCase().includes('rupee')) {
                currency = 'INR';
            }
            else if (match[0].includes('$') || match[0].toLowerCase().includes('dollar')) {
                currency = 'USD';
            }
            else if (match[0].includes('€') || match[0].toLowerCase().includes('euro')) {
                currency = 'EUR';
            }
            return {
                type: 'amount',
                raw: match[0],
                value: { amount, currency },
                position: { start: match.index, end: amountRegex.lastIndex },
                confidence: 0.9,
            };
        }
        const numberRegex = /\b(\d+(?:,\d{3})*(?:\.\d+)?)\b/g;
        match = numberRegex.exec(message);
        if (match) {
            const amountStr = match[1];
            const amount = parseFloat(amountStr.replace(/,/g, ''));
            this.logger.log(`Fallback amount extraction: found ${amount} in "${message}"`);
            if (!isNaN(amount)) {
                return {
                    type: 'amount',
                    raw: match[0],
                    value: { amount, currency: 'INR' },
                    position: { start: match.index, end: numberRegex.lastIndex },
                    confidence: 0.7,
                };
            }
        }
        return null;
    }
    extractSplitMethod(message) {
        if (this.patterns.splitEqual.test(message)) {
            return {
                type: 'split',
                raw: message.match(this.patterns.splitEqual)[0],
                value: parsed_message_dto_1.SplitMethod.EQUAL,
                confidence: 0.9,
            };
        }
        const customMatch = message.match(this.patterns.splitCustom);
        if (customMatch) {
            return {
                type: 'split',
                raw: customMatch[0],
                value: parsed_message_dto_1.SplitMethod.CUSTOM,
                confidence: 0.7,
            };
        }
        return null;
    }
    extractDate(message) {
        const now = new Date();
        if (this.patterns.dateToday.test(message)) {
            return {
                type: 'date',
                raw: message.match(this.patterns.dateToday)[0],
                value: { date: now, expression: 'today' },
                confidence: 1.0,
            };
        }
        if (this.patterns.dateYesterday.test(message)) {
            const yesterday = new Date(now);
            yesterday.setDate(yesterday.getDate() - 1);
            return {
                type: 'date',
                raw: message.match(this.patterns.dateYesterday)[0],
                value: { date: yesterday, expression: 'yesterday' },
                confidence: 1.0,
            };
        }
        if (this.patterns.dateTomorrow.test(message)) {
            const tomorrow = new Date(now);
            tomorrow.setDate(tomorrow.getDate() + 1);
            return {
                type: 'date',
                raw: message.match(this.patterns.dateTomorrow)[0],
                value: { date: tomorrow, expression: 'tomorrow' },
                confidence: 1.0,
            };
        }
        if (this.patterns.dateLastMonth.test(message)) {
            return {
                type: 'date',
                raw: message.match(this.patterns.dateLastMonth)[0],
                value: { date: null, expression: 'last month' },
                confidence: 0.9,
            };
        }
        if (this.patterns.dateLastWeek.test(message)) {
            return {
                type: 'date',
                raw: message.match(this.patterns.dateLastWeek)[0],
                value: { date: null, expression: 'last week' },
                confidence: 0.9,
            };
        }
        const specificMatch = message.match(this.patterns.dateSpecific);
        if (specificMatch) {
            const day = parseInt(specificMatch[1], 10);
            const month = parseInt(specificMatch[2], 10) - 1;
            const year = specificMatch[3] ? parseInt(specificMatch[3], 10) : now.getFullYear();
            const date = new Date(year < 100 ? 2000 + year : year, month, day);
            return {
                type: 'date',
                raw: specificMatch[0],
                value: { date, expression: specificMatch[0] },
                confidence: 0.95,
            };
        }
        return null;
    }
    extractAccountReference(message) {
        const match = message.match(this.patterns.accountRef);
        if (match) {
            return {
                type: 'account',
                raw: match[0],
                value: match[2].trim(),
                confidence: 0.8,
            };
        }
        return null;
    }
    detectTransactionType(message) {
        if (this.patterns.paid.test(message)) {
            return parsed_message_dto_1.TransactionType.EXPENSE;
        }
        if (this.patterns.received.test(message)) {
            return parsed_message_dto_1.TransactionType.INCOME;
        }
        if (this.patterns.transferred.test(message)) {
            return parsed_message_dto_1.TransactionType.TRANSFER;
        }
        return null;
    }
    classifyIntent(message, parsed) {
        const lowerMessage = message.toLowerCase();
        if (lowerMessage.includes('help') || lowerMessage.includes('how to')) {
            return parsed_message_dto_1.MessageIntent.HELP;
        }
        if (lowerMessage.match(/\b(analyze|analysis|insight|report|summary|trend)\b/)) {
            return parsed_message_dto_1.MessageIntent.ANALYSIS;
        }
        if (lowerMessage.match(/\b(how much|what|when|where|show|display|list|find)\b/)) {
            return parsed_message_dto_1.MessageIntent.QUERY;
        }
        if (lowerMessage.match(/\b(settle|settlement|balance|owe|owed)\b/) &&
            parsed.mentions?.length > 0) {
            return parsed_message_dto_1.MessageIntent.GROUP_OPERATION;
        }
        if (lowerMessage.match(/\b(set|configure|change|update)\s+(my|default|preference)\b/)) {
            return parsed_message_dto_1.MessageIntent.SETTINGS;
        }
        if (parsed.amount ||
            parsed.transactionType ||
            lowerMessage.match(/\b(add|create|record|log)\s+(transaction|expense|income)\b/)) {
            return parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION;
        }
        return parsed_message_dto_1.MessageIntent.UNKNOWN;
    }
    extractDescription(message, parsed) {
        let description = message;
        if (parsed.entities) {
            for (const entity of parsed.entities) {
                if (entity.raw) {
                    description = description.replace(entity.raw, '');
                }
            }
        }
        description = description.replace(/\b(paid|spent|received|got|add|create|record|for|on|at|in|using|via|from|to|with)\b/gi, '');
        description = description.replace(/\s+/g, ' ').trim();
        return description || 'Transaction';
    }
    calculateConfidence(parsed) {
        let confidence = 0;
        if (parsed.intent !== parsed_message_dto_1.MessageIntent.UNKNOWN) {
            confidence += 0.2;
        }
        if (parsed.amount) {
            confidence += 0.25;
        }
        if (parsed.transactionType) {
            confidence += 0.15;
        }
        const entityCount = parsed.entities?.length || 0;
        if (entityCount > 0) {
            confidence += Math.min(0.3, entityCount * 0.1);
        }
        if (parsed.description && parsed.description.length > 2) {
            confidence += 0.1;
        }
        return Math.min(1.0, confidence);
    }
};
exports.NlpParserService = NlpParserService;
exports.NlpParserService = NlpParserService = NlpParserService_1 = __decorate([
    (0, common_1.Injectable)()
], NlpParserService);
//# sourceMappingURL=nlp-parser.service.js.map