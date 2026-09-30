"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var OneCardStatementParserService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.OneCardStatementParserService = void 0;
const common_1 = require("@nestjs/common");
const statement_date_utils_1 = require("./statement-date-utils");
const statement_subtype_utils_1 = require("./statement-subtype-utils");
const credit_card_statement_fields_util_1 = require("./credit-card-statement-fields.util");
const REPAYMENT_PATTERN = /\b(?:repay|paid\s*via|refund|reversal|cashback\s*credit)\b/i;
const TRANSACTION_TYPE_PATTERN = /^[A-Z][A-Z_]*$/;
const NUMERIC_PATTERN = /^-?[\d,]+(\.\d+)?$/;
let OneCardStatementParserService = OneCardStatementParserService_1 = class OneCardStatementParserService {
    constructor() {
        this.logger = new common_1.Logger(OneCardStatementParserService_1.name);
    }
    parseStatement(text, tables) {
        const notes = [];
        const cardNumber = (0, credit_card_statement_fields_util_1.extractCardNumber)(text);
        const issuer = (0, credit_card_statement_fields_util_1.detectIssuer)(text) || 'OneCard';
        const statementPeriod = (0, credit_card_statement_fields_util_1.extractStatementPeriod)(text);
        const totalAmountDue = (0, credit_card_statement_fields_util_1.extractLabeledAmount)(text, /Total Amount Due/i);
        const minimumAmountDue = (0, credit_card_statement_fields_util_1.extractLabeledAmount)(text, /Minimum Amount Due/i);
        const paymentDueDate = (0, credit_card_statement_fields_util_1.extractPaymentDueDate)(text);
        const seedYear = statementPeriod
            ? parseInt(statementPeriod.from.slice(0, 4), 10)
            : new Date().getFullYear();
        const transactions = this.extractTransactions(tables || [], seedYear);
        if (transactions.length === 0) {
            notes.push('No transaction rows found (expects rows starting with a "DD Mon" date).');
        }
        const confidence = this.calculateConfidence(transactions, cardNumber, statementPeriod);
        this.logger.log(`OneCard parser extracted ${transactions.length} transactions with ${confidence}% confidence`);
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
        const isOneCard = /getonecard\.app|BOBCARD|\bOneCard\b/i.test(text);
        if (!isOneCard)
            return 0;
        let score = 60;
        if (/minimum\s*amount\s*due/i.test(text))
            score += 15;
        if (/reward\s*points/i.test(text))
            score += 15;
        if (/merchant\s*name/i.test(text))
            score += 10;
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
                rawRows.push({
                    dayMonth,
                    description: cells[1],
                    amountStr,
                    classified: this.classifyMiddleCells(cells),
                });
            }
        }
        const inferredYears = (0, statement_date_utils_1.inferYears)(rawRows.map((r) => r.dayMonth), seedYear);
        return rawRows.map((row, index) => {
            const year = inferredYears[index];
            const date = `${year}-${String(row.dayMonth.month).padStart(2, '0')}-${String(row.dayMonth.day).padStart(2, '0')}`;
            const amount = Math.abs((0, credit_card_statement_fields_util_1.parseAmount)(row.amountStr));
            const type = REPAYMENT_PATTERN.test(row.description) ? 'credit' : 'debit';
            return {
                date,
                description: row.description,
                amount,
                type,
                category: row.classified.category,
                location: row.classified.location,
                rewardPoints: row.classified.rewardPoints,
                channel: row.classified.transactionRail,
                ...(0, statement_subtype_utils_1.detectTransactionSubType)(row.description),
            };
        });
    }
    classifyMiddleCells(cells) {
        const middle = cells.slice(2, cells.length - 1);
        const railIndex = middle.findIndex((cell) => TRANSACTION_TYPE_PATTERN.test(cell));
        const categoryParts = [];
        const locationParts = [];
        let rewardPoints;
        middle.forEach((cell, index) => {
            if (index === railIndex)
                return;
            if (NUMERIC_PATTERN.test(cell)) {
                rewardPoints = (0, credit_card_statement_fields_util_1.parseAmount)(cell);
                return;
            }
            if (railIndex === -1 || index < railIndex) {
                categoryParts.push(cell);
            }
            else {
                locationParts.push(cell);
            }
        });
        return {
            category: categoryParts.join(' ') || undefined,
            transactionRail: railIndex >= 0 ? middle[railIndex] : undefined,
            location: locationParts.join(' ') || undefined,
            rewardPoints,
        };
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
exports.OneCardStatementParserService = OneCardStatementParserService;
exports.OneCardStatementParserService = OneCardStatementParserService = OneCardStatementParserService_1 = __decorate([
    (0, common_1.Injectable)()
], OneCardStatementParserService);
//# sourceMappingURL=onecard-statement-parser.service.js.map