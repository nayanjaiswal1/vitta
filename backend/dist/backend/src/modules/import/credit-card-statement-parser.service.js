"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var CreditCardStatementParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreditCardStatementParserService = void 0;
const common_1 = require("@nestjs/common");
const statement_date_utils_1 = require("./statement-date-utils");
const statement_subtype_utils_1 = require("./statement-subtype-utils");
const REPAYMENT_PATTERN = /\b(?:repay|paid\s*via|refund|reversal|cashback\s*credit)\b/i;
let CreditCardStatementParserService = CreditCardStatementParserService_1 = class CreditCardStatementParserService {
    constructor() {
        this.logger = new common_1.Logger(CreditCardStatementParserService_1.name);
    }
    parseStatement(text, tables) {
        const notes = [];
        const cardNumber = this.extractCardNumber(text);
        const issuer = this.detectIssuer(text);
        const statementPeriod = this.extractStatementPeriod(text);
        const totalAmountDue = this.extractLabeledAmount(text, /Total Amount Due/i);
        const minimumAmountDue = this.extractLabeledAmount(text, /Minimum Amount Due/i);
        const paymentDueDate = this.extractPaymentDueDate(text);
        const seedYear = statementPeriod
            ? parseInt(statementPeriod.from.slice(0, 4), 10)
            : new Date().getFullYear();
        const transactions = this.extractTransactions(tables || [], seedYear);
        if (transactions.length === 0) {
            notes.push('No transaction rows found (expects rows starting with a "DD Mon" date).');
        }
        const confidence = this.calculateConfidence(transactions, cardNumber, statementPeriod);
        this.logger.log(`Credit-card parser extracted ${transactions.length} transactions with ${confidence}% confidence`);
        return {
            transactions,
            cardNumber,
            issuer,
            statementPeriod,
            totalAmountDue,
            minimumAmountDue,
            paymentDueDate,
            confidence,
            parserNotes: notes.length > 0 ? notes : undefined,
        };
    }
    supportsScore(text) {
        let score = 0;
        if (/credit\s*card\s*(number|statement)/i.test(text))
            score += 40;
        if (/minimum\s*amount\s*due/i.test(text))
            score += 25;
        if (/payment\s*due\s*date/i.test(text))
            score += 15;
        if (/total\s*amount\s*due/i.test(text))
            score += 10;
        if (/\d{4}-?\d{2}XX-?XXXX-?\d{4}/i.test(text))
            score += 20;
        return Math.min(100, score);
    }
    extractTransactions(tables, seedYear) {
        const rawRows = [];
        for (const table of tables) {
            for (const row of table.data) {
                const cells = row.cells.map((c) => c.trim()).filter(Boolean);
                if (cells.length < 3)
                    continue;
                const dayMonth = (0, statement_date_utils_1.parseYearlessDate)(cells[0]);
                if (!dayMonth)
                    continue;
                const amountStr = cells[cells.length - 1];
                if (!/\d/.test(amountStr))
                    continue;
                rawRows.push({ dayMonth, description: cells[1], amountStr });
            }
        }
        const inferredYears = (0, statement_date_utils_1.inferYears)(rawRows.map((r) => r.dayMonth), seedYear);
        return rawRows.map((row, index) => {
            const year = inferredYears[index];
            const date = `${year}-${String(row.dayMonth.month).padStart(2, '0')}-${String(row.dayMonth.day).padStart(2, '0')}`;
            const amount = Math.abs(this.parseAmount(row.amountStr));
            const type = REPAYMENT_PATTERN.test(row.description) ? 'credit' : 'debit';
            return {
                date,
                description: row.description,
                amount,
                type,
                ...(0, statement_subtype_utils_1.detectTransactionSubType)(row.description),
            };
        });
    }
    extractCardNumber(text) {
        const match = text.match(/Card\s*Number\s*[\r\n]*\s*([\dX]{4}[\dX\-]{6,20}[\dX]{4})/i);
        return match ? match[1] : undefined;
    }
    detectIssuer(text) {
        const match = text.match(/(?:BOBCARD|OneCard|HDFC Bank|ICICI Bank|SBI Card|Axis Bank|Kotak Mahindra Bank|American Express|Amex)/i);
        return match ? match[0] : undefined;
    }
    extractStatementPeriod(text) {
        const match = text.match(/\((\d{1,2}\s+\w+\s+\d{4})\s*-\s*(\d{1,2}\s+\w+\s+\d{4})\)/);
        if (!match)
            return undefined;
        const parse = (s) => {
            const d = new Date(s);
            return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
        };
        const from = parse(match[1]);
        const to = parse(match[2]);
        return from && to ? { from, to } : undefined;
    }
    extractLabeledAmount(text, label) {
        const labelMatch = text.match(label);
        if (!labelMatch)
            return undefined;
        const after = text.slice(labelMatch.index + labelMatch[0].length, labelMatch.index + labelMatch[0].length + 60);
        const amountMatch = after.match(/([\d,]+\.\d{2})/);
        return amountMatch ? this.parseAmount(amountMatch[1]) : undefined;
    }
    extractPaymentDueDate(text) {
        const match = text.match(/Payment\s*Due\s*Date\s*[\r\n]*\s*(\d{1,2}\s+\w+\s+\d{4})/i);
        if (!match)
            return undefined;
        const d = new Date(match[1]);
        return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
    }
    parseAmount(amountStr) {
        const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
        return parseFloat(cleaned) || 0;
    }
    calculateConfidence(transactions, cardNumber, statementPeriod) {
        let confidence = 0;
        if (transactions.length > 0) {
            confidence += 40;
            if (transactions.length > 3)
                confidence += 15;
            if (transactions.length > 10)
                confidence += 15;
        }
        if (cardNumber)
            confidence += 15;
        if (statementPeriod)
            confidence += 15;
        return Math.min(100, confidence);
    }
};
exports.CreditCardStatementParserService = CreditCardStatementParserService;
exports.CreditCardStatementParserService = CreditCardStatementParserService = CreditCardStatementParserService_1 = __decorate([
    (0, common_1.Injectable)()
], CreditCardStatementParserService);
//# sourceMappingURL=credit-card-statement-parser.service.js.map