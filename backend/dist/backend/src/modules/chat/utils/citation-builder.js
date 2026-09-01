"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CitationBuilder = void 0;
const entities_1 = require("../../../database/entities");
class CitationBuilder {
    constructor() {
        this.sources = [];
    }
    addSource(transaction) {
        const context = {
            id: transaction.id,
            date: transaction.date instanceof Date
                ? transaction.date.toISOString().split('T')[0]
                : String(transaction.date),
            description: transaction.description,
            amount: Number(transaction.amount),
            category: transaction.category?.name || 'Uncategorized',
            type: transaction.type,
        };
        const existingIndex = this.sources.findIndex((s) => s.id === transaction.id);
        if (existingIndex >= 0) {
            return existingIndex + 1;
        }
        this.sources.push(context);
        return this.sources.length;
    }
    addSources(transactions) {
        return transactions.map((t) => this.addSource(t));
    }
    formatContext() {
        if (this.sources.length === 0) {
            return '';
        }
        const lines = this.sources.map((source, index) => {
            const sign = source.type === entities_1.TransactionType.INCOME ? '+' : '-';
            return `[${index + 1}] ${source.date} | ${source.description} | ${sign}$${source.amount.toFixed(2)} | ${source.category}`;
        });
        return lines.join('\n');
    }
    formatDisplay() {
        if (this.sources.length === 0) {
            return '';
        }
        const lines = this.sources.map((source, index) => {
            const sign = source.type === entities_1.TransactionType.INCOME ? '+' : '-';
            return `[${index + 1}] ${source.description} - ${sign}$${source.amount.toFixed(2)} on ${source.date}`;
        });
        return lines.join('\n');
    }
    getCitations() {
        return this.sources.map((source, index) => ({
            index: index + 1,
            transactionId: source.id,
        }));
    }
    getCitationDetails() {
        return [...this.sources];
    }
    getSourceByIndex(index) {
        return this.sources[index - 1];
    }
    clear() {
        this.sources = [];
    }
    hasSources() {
        return this.sources.length > 0;
    }
    getSourceCount() {
        return this.sources.length;
    }
    getCitationInstructions() {
        if (this.sources.length === 0) {
            return '';
        }
        return `When referencing specific transactions, use [N] citation markers (e.g., [1], [2]) to indicate which transaction you're referring to.`;
    }
}
exports.CitationBuilder = CitationBuilder;
//# sourceMappingURL=citation-builder.js.map