"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractCardNumber = extractCardNumber;
exports.detectIssuer = detectIssuer;
exports.extractStatementPeriod = extractStatementPeriod;
exports.extractLabeledAmount = extractLabeledAmount;
exports.extractPaymentDueDate = extractPaymentDueDate;
exports.parseAmount = parseAmount;
function extractCardNumber(text) {
    const match = text.match(/Card\s*Number\s*[\r\n]*\s*([\dX]{4}[\dX\-]{6,20}[\dX]{4})/i);
    return match ? match[1] : undefined;
}
function detectIssuer(text) {
    const match = text.match(/(?:BOBCARD|OneCard|HDFC Bank|ICICI Bank|SBI Card|Axis Bank|Kotak Mahindra Bank|American Express|Amex)/i);
    return match ? match[0] : undefined;
}
function extractStatementPeriod(text) {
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
function extractLabeledAmount(text, label) {
    const labelMatch = text.match(label);
    if (!labelMatch)
        return undefined;
    const after = text.slice(labelMatch.index + labelMatch[0].length, labelMatch.index + labelMatch[0].length + 60);
    const amountMatch = after.match(/([\d,]+\.\d{2})/);
    return amountMatch ? parseAmount(amountMatch[1]) : undefined;
}
function extractPaymentDueDate(text) {
    const match = text.match(/Payment\s*Due\s*Date\s*[\r\n]*\s*(\d{1,2}\s+\w+\s+\d{4})/i);
    if (!match)
        return undefined;
    const d = new Date(match[1]);
    return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}
function parseAmount(amountStr) {
    const cleaned = amountStr.replace(/[$,£€₹]/g, '').trim();
    return parseFloat(cleaned) || 0;
}
//# sourceMappingURL=credit-card-statement-fields.util.js.map