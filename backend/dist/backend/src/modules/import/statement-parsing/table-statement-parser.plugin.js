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
exports.TableStatementParserPlugin = void 0;
const common_1 = require("@nestjs/common");
const bank_statement_regex_parser_service_1 = require("../bank-statement-regex-parser.service");
let TableStatementParserPlugin = class TableStatementParserPlugin {
    constructor(regexParser) {
        this.regexParser = regexParser;
        this.id = 'table-layout';
        this.version = '1.0.0';
    }
    supports(document) {
        return document.tables?.length ? 85 : 10;
    }
    async parse(document) {
        const result = await this.regexParser.parseStatement(document.extractedText, document.tables);
        const notes = [...(result.parserNotes || [])];
        if (!document.tables?.length) {
            notes.push('No tables found for table-layout parser.');
        }
        return {
            parserId: this.id,
            parserVersion: this.version,
            transactions: result.transactions,
            openingBalance: result.openingBalance,
            closingBalance: result.closingBalance,
            accountNumber: result.accountNumber,
            bankName: result.bankName,
            statementPeriod: result.statementPeriod,
            confidence: Math.min(100, result.confidence + (document.tables?.length ? 5 : 0)),
            coverage: result.transactions.length / Math.max(document.expectedTransactionRows, 1),
            parserNotes: notes,
        };
    }
};
exports.TableStatementParserPlugin = TableStatementParserPlugin;
exports.TableStatementParserPlugin = TableStatementParserPlugin = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [bank_statement_regex_parser_service_1.BankStatementRegexParserService])
], TableStatementParserPlugin);
//# sourceMappingURL=table-statement-parser.plugin.js.map