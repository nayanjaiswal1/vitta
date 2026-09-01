"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatementValidationService = void 0;
const common_1 = require("@nestjs/common");
let StatementValidationService = class StatementValidationService {
    validate(document, result) {
        const issues = [];
        let adjustedConfidence = result.confidence;
        if (result.transactions.length === 0) {
            issues.push({
                code: 'missing_columns',
                severity: 'error',
                message: 'No transactions were extracted from the statement.',
            });
            adjustedConfidence -= 40;
        }
        const malformedTransactions = result.transactions.filter((transaction) => !transaction.date || !transaction.description || transaction.amount <= 0);
        if (malformedTransactions.length > 0) {
            issues.push({
                code: 'missing_columns',
                severity: 'error',
                message: `${malformedTransactions.length} transactions are missing required fields.`,
            });
            adjustedConfidence -= 20;
        }
        if (document.expectedTransactionRows > 0) {
            const coverage = result.transactions.length / document.expectedTransactionRows;
            if (coverage < 0.6) {
                issues.push({
                    code: 'layout_shift',
                    severity: 'warning',
                    message: `Parser coverage is low (${Math.round(coverage * 100)}% of expected rows).`,
                });
                adjustedConfidence -= 15;
            }
        }
        if (document.fileType === 'scanned-pdf' ||
            document.fileType === 'image' ||
            (document.ocrConfidence !== undefined && document.ocrConfidence < 75)) {
            const garbledRatio = this.getGarbledCharacterRatio(document.extractedText);
            if (garbledRatio > 0.03) {
                issues.push({
                    code: 'ocr_noise',
                    severity: 'warning',
                    message: 'OCR noise detected in extracted text.',
                });
                adjustedConfidence -= 10;
            }
        }
        if (this.hasCurrencyMismatch(document.detectedCurrency, result.transactions)) {
            issues.push({
                code: 'currency_inconsistency',
                severity: 'warning',
                message: 'Detected multiple or conflicting currencies in the parsed transactions.',
            });
            adjustedConfidence -= 10;
        }
        const balanceIssue = this.checkBalanceConsistency(result.transactions, result.openingBalance);
        if (balanceIssue) {
            issues.push(balanceIssue);
            adjustedConfidence -= 15;
        }
        return {
            issues,
            adjustedConfidence: Math.max(0, adjustedConfidence),
            shouldEscalateToAi: issues.some((issue) => issue.severity === 'error') || adjustedConfidence < 75,
        };
    }
    getGarbledCharacterRatio(text) {
        if (!text) {
            return 0;
        }
        const garbledCharacters = text.match(/[�]|[^\x09\x0A\x0D\x20-\x7E]/g);
        return (garbledCharacters?.length || 0) / text.length;
    }
    hasCurrencyMismatch(documentCurrency, transactions) {
        const currencies = new Set(transactions
            .map((transaction) => transaction.category)
            .filter((value) => Boolean(value && /^[A-Z]{3}$/.test(value))));
        if (documentCurrency && currencies.size > 0 && !currencies.has(documentCurrency)) {
            return true;
        }
        return currencies.size > 1;
    }
    checkBalanceConsistency(transactions, openingBalance) {
        if (openingBalance === undefined || transactions.length === 0) {
            return null;
        }
        let runningBalance = openingBalance;
        let checkedBalances = 0;
        let mismatches = 0;
        for (const transaction of transactions) {
            runningBalance += transaction.type === 'credit' ? transaction.amount : -transaction.amount;
            if (transaction.balance !== undefined) {
                checkedBalances += 1;
                if (Math.abs(transaction.balance - runningBalance) > 0.01) {
                    mismatches += 1;
                }
            }
        }
        if (checkedBalances > 0 && mismatches / checkedBalances > 0.2) {
            return {
                code: 'balance_mismatch',
                severity: 'warning',
                message: 'Running balance continuity check failed for part of the statement.',
            };
        }
        return null;
    }
};
exports.StatementValidationService = StatementValidationService;
exports.StatementValidationService = StatementValidationService = __decorate([
    (0, common_1.Injectable)()
], StatementValidationService);
//# sourceMappingURL=statement-validation.service.js.map