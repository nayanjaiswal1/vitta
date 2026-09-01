"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var IntentClassifierService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntentClassifierService = void 0;
const common_1 = require("@nestjs/common");
const parsed_message_dto_1 = require("./dto/parsed-message.dto");
let IntentClassifierService = IntentClassifierService_1 = class IntentClassifierService {
    constructor() {
        this.logger = new common_1.Logger(IntentClassifierService_1.name);
        this.intentPatterns = {
            [parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION]: [
                { pattern: /\b(paid|spent|bought|purchased|expense)\b/i, weight: 0.3 },
                { pattern: /\b(received|got|earned|income)\b/i, weight: 0.3 },
                { pattern: /\b(transfer(?:red)?|moved|sent)\b/i, weight: 0.3 },
                { pattern: /\b(add|create|record|log)\s+(transaction|expense|income)\b/i, weight: 0.4 },
                { pattern: /₹|Rs\.?|\$|USD|EUR|€|\d+(?:,\d{3})*(?:\.\d{2})?/, weight: 0.2 },
            ],
            [parsed_message_dto_1.MessageIntent.QUERY]: [
                { pattern: /\b(how much|what|when|where|which)\b/i, weight: 0.3 },
                { pattern: /\b(show|display|list|find|search)\b/i, weight: 0.25 },
                { pattern: /\b(spent|expenses|transactions|balance)\b.*\?/, weight: 0.2 },
                { pattern: /\blast\s+(week|month|year|day)\b/i, weight: 0.15 },
                { pattern: /\b(in|on|for|during)\s+[a-z]+\b/i, weight: 0.1 },
            ],
            [parsed_message_dto_1.MessageIntent.ANALYSIS]: [
                { pattern: /\b(analyze|analysis|insight|insights)\b/i, weight: 0.4 },
                { pattern: /\b(report|summary|overview)\b/i, weight: 0.3 },
                { pattern: /\b(trend|pattern|breakdown|distribution)\b/i, weight: 0.3 },
                { pattern: /\b(compare|comparison|vs|versus)\b/i, weight: 0.2 },
                { pattern: /\b(spending|savings|budget)\s+(habit|pattern|behavior)\b/i, weight: 0.3 },
            ],
            [parsed_message_dto_1.MessageIntent.GROUP_OPERATION]: [
                { pattern: /\b(settle|settlement)\b/i, weight: 0.4 },
                { pattern: /\b(owe|owed|owing)\b/i, weight: 0.3 },
                { pattern: /\b(balance|balances)\b.*\bgroup\b/i, weight: 0.3 },
                { pattern: /\b(split|share|divide)\b/i, weight: 0.2 },
                { pattern: /@[a-zA-Z0-9_]+/, weight: 0.15 },
            ],
            [parsed_message_dto_1.MessageIntent.SETTINGS]: [
                { pattern: /\b(set|setup|configure|config)\b/i, weight: 0.3 },
                { pattern: /\b(change|update|modify)\b.*\b(preference|setting|default)\b/i, weight: 0.3 },
                { pattern: /\b(my|default)\s+(account|category|currency)\b/i, weight: 0.2 },
                { pattern: /\b(enable|disable|turn\s+(?:on|off))\b/i, weight: 0.2 },
            ],
            [parsed_message_dto_1.MessageIntent.HELP]: [
                { pattern: /\b(help|how\s+to|how\s+do\s+i|can\s+you)\b/i, weight: 0.4 },
                { pattern: /\bwhat\s+(is|are|can)\b/i, weight: 0.2 },
                { pattern: /\b(explain|show\s+me|tell\s+me)\b/i, weight: 0.2 },
                { pattern: /\?$/, weight: 0.1 },
            ],
        };
    }
    classify(message, parsedData) {
        this.logger.log(`Classifying intent for message: "${message}"`);
        const scores = {
            [parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION]: 0,
            [parsed_message_dto_1.MessageIntent.QUERY]: 0,
            [parsed_message_dto_1.MessageIntent.ANALYSIS]: 0,
            [parsed_message_dto_1.MessageIntent.GROUP_OPERATION]: 0,
            [parsed_message_dto_1.MessageIntent.SETTINGS]: 0,
            [parsed_message_dto_1.MessageIntent.HELP]: 0,
            [parsed_message_dto_1.MessageIntent.UNKNOWN]: 0,
        };
        for (const [intent, patterns] of Object.entries(this.intentPatterns)) {
            for (const { pattern, weight } of patterns) {
                if (pattern.test(message)) {
                    scores[intent] += weight;
                }
            }
        }
        if (parsedData) {
            if (parsedData.amount) {
                scores[parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION] += 0.3;
            }
            if (parsedData.transactionType) {
                scores[parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION] += 0.2;
            }
            if (parsedData.mentions && parsedData.mentions.length > 0) {
                scores[parsed_message_dto_1.MessageIntent.GROUP_OPERATION] += 0.2;
                scores[parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION] += 0.15;
            }
            if (parsedData.splitMethod) {
                scores[parsed_message_dto_1.MessageIntent.GROUP_OPERATION] += 0.25;
                scores[parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION] += 0.2;
            }
            if (parsedData.dateExpression === 'last month' || parsedData.dateExpression === 'last week') {
                scores[parsed_message_dto_1.MessageIntent.QUERY] += 0.2;
                scores[parsed_message_dto_1.MessageIntent.ANALYSIS] += 0.15;
            }
        }
        let maxIntent = parsed_message_dto_1.MessageIntent.UNKNOWN;
        let maxScore = 0;
        for (const [intent, score] of Object.entries(scores)) {
            if (score > maxScore) {
                maxScore = score;
                maxIntent = intent;
            }
        }
        if (maxScore < 0.3 && (parsedData?.amount || parsedData?.transactionType)) {
            maxIntent = parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION;
            maxScore = 0.5;
        }
        const confidence = Math.min(1.0, maxScore);
        this.logger.log(`Classified intent: ${maxIntent} with confidence ${confidence.toFixed(2)}`);
        return { intent: maxIntent, confidence };
    }
    detectTransactionSubtype(message, intent) {
        if (intent !== parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION) {
            return { type: null, confidence: 0 };
        }
        const subtypeScores = {
            [parsed_message_dto_1.TransactionType.EXPENSE]: 0,
            [parsed_message_dto_1.TransactionType.INCOME]: 0,
            [parsed_message_dto_1.TransactionType.TRANSFER]: 0,
            [parsed_message_dto_1.TransactionType.GROUP_EXPENSE]: 0,
        };
        if (/\b(paid|spent|bought|purchased|expense|bill|purchase)\b/i.test(message)) {
            subtypeScores[parsed_message_dto_1.TransactionType.EXPENSE] += 0.4;
        }
        if (/\b(received|got|earned|income|salary|credit|refund)\b/i.test(message)) {
            subtypeScores[parsed_message_dto_1.TransactionType.INCOME] += 0.4;
        }
        if (/\b(transfer(?:red)?|moved|sent)\b.*\b(to|from|between)\b/i.test(message)) {
            subtypeScores[parsed_message_dto_1.TransactionType.TRANSFER] += 0.4;
        }
        if (/\b(split|share|divide|equally|with)\b/i.test(message) && /@[a-zA-Z0-9_]+/.test(message)) {
            subtypeScores[parsed_message_dto_1.TransactionType.GROUP_EXPENSE] += 0.5;
        }
        else if (/\b(split|share|divide)\b/i.test(message)) {
            subtypeScores[parsed_message_dto_1.TransactionType.GROUP_EXPENSE] += 0.2;
        }
        let maxType = parsed_message_dto_1.TransactionType.EXPENSE;
        let maxScore = 0;
        for (const [type, score] of Object.entries(subtypeScores)) {
            if (score > maxScore) {
                maxScore = score;
                maxType = type;
            }
        }
        if (maxScore < 0.2) {
            return { type: parsed_message_dto_1.TransactionType.EXPENSE, confidence: 0.5 };
        }
        const confidence = Math.min(1.0, maxScore);
        this.logger.log(`Detected transaction subtype: ${maxType} with confidence ${confidence.toFixed(2)}`);
        return { type: maxType, confidence };
    }
    suggestNextActions(intent, parsedData) {
        const suggestions = [];
        switch (intent) {
            case parsed_message_dto_1.MessageIntent.CREATE_TRANSACTION:
                if (!parsedData?.amount) {
                    suggestions.push('How much was the amount?');
                }
                if (!parsedData?.description) {
                    suggestions.push('What was it for?');
                }
                if (!parsedData?.hashtags || parsedData.hashtags.length === 0) {
                    suggestions.push('Would you like to categorize it? (e.g., #Food, #Transport)');
                }
                break;
            case parsed_message_dto_1.MessageIntent.QUERY:
                suggestions.push('Show transactions from last week');
                suggestions.push('What did I spend on food?');
                suggestions.push('Show all expenses above ₹1000');
                break;
            case parsed_message_dto_1.MessageIntent.ANALYSIS:
                suggestions.push('Show spending trends for this month');
                suggestions.push('Compare spending with last month');
                suggestions.push('Analyze my food expenses');
                break;
            case parsed_message_dto_1.MessageIntent.GROUP_OPERATION:
                suggestions.push('Show group balances');
                suggestions.push('Settle up with @username');
                suggestions.push('Show group expenses for @GroupName');
                break;
            case parsed_message_dto_1.MessageIntent.HELP:
                suggestions.push('How do I add an expense?');
                suggestions.push('How do I split a bill?');
                suggestions.push('What can you help me with?');
                break;
            default:
                suggestions.push('Add an expense');
                suggestions.push('Show recent transactions');
                suggestions.push('Analyze my spending');
        }
        return suggestions.slice(0, 3);
    }
};
exports.IntentClassifierService = IntentClassifierService;
exports.IntentClassifierService = IntentClassifierService = IntentClassifierService_1 = __decorate([
    (0, common_1.Injectable)()
], IntentClassifierService);
//# sourceMappingURL=intent-classifier.service.js.map