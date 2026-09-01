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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RegexStatementParserPlugin = void 0;
const common_1 = require("@nestjs/common");
const bank_statement_regex_parser_service_1 = require("../bank-statement-regex-parser.service");
let RegexStatementParserPlugin = class RegexStatementParserPlugin {
    constructor(regexParser) {
        this.regexParser = regexParser;
        this.id = 'regex-core';
        this.version = '1.0.0';
    }
    supports(document) {
        if (!document.hasEmbeddedText) {
            return 20;
        }
        return document.tables?.length ? 72 : 65;
    }
    async parse(document) {
        const result = await this.regexParser.parseStatement(document.extractedText, document.tables);
        const expectedRows = Math.max(document.expectedTransactionRows, result.transactions.length, 1);
        return {
            parserId: this.id,
            parserVersion: this.version,
            transactions: result.transactions,
            openingBalance: result.openingBalance,
            closingBalance: result.closingBalance,
            accountNumber: result.accountNumber,
            bankName: result.bankName,
            statementPeriod: result.statementPeriod,
            confidence: result.confidence,
            coverage: result.transactions.length / expectedRows,
            parserNotes: result.parserNotes,
        };
    }
};
exports.RegexStatementParserPlugin = RegexStatementParserPlugin;
exports.RegexStatementParserPlugin = RegexStatementParserPlugin = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [bank_statement_regex_parser_service_1.BankStatementRegexParserService])
], RegexStatementParserPlugin);
//# sourceMappingURL=regex-statement-parser.plugin.js.map