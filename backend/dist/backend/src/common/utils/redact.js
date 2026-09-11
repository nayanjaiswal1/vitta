"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redactMcpResult = redactMcpResult;
exports.redactPii = redactPii;
const entities_1 = require("../../database/entities");
const ALWAYS_DROP = [
    'statementPassword',
    'alternateAccountNumbers',
    'iban',
    'swiftCode',
    'routingNumber',
    'matchingKeywords',
];
const MASK_UNLESS_ADMIN = ['ifscCode', 'accountNumberLast4'];
const ACCOUNT_NOISE_FIELDS = [
    'reconciliationStatus',
    'lastReconciledAt',
    'lastReconciledBalance',
    'isTemporary',
    'tempAccountSource',
    'linkedToAccountId',
    'statementMetadata',
    'matchingConfidence',
];
const GENERIC_NOISE_FIELDS = ['deletedAt', 'version'];
const BALANCE_FIELDS = ['balance', 'totalBalance'];
function maskTail(value, visible = 4) {
    return `••••${value.slice(-visible)}`;
}
function isAccountShape(value) {
    return (!!value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !(value instanceof Date) &&
        ('accountNumberLast4' in value || 'bankName' in value));
}
function redactMcpResult(value, scopes, maskBalances) {
    if (Array.isArray(value)) {
        return value.map((item) => redactMcpResult(item, scopes, maskBalances));
    }
    if (!value || typeof value !== 'object' || value instanceof Date) {
        return value;
    }
    const isAdmin = scopes.includes(entities_1.ApiTokenScope.ADMIN);
    const out = { ...value };
    for (const key of GENERIC_NOISE_FIELDS)
        delete out[key];
    if (isAccountShape(out)) {
        for (const key of ALWAYS_DROP)
            delete out[key];
        for (const key of ACCOUNT_NOISE_FIELDS)
            delete out[key];
        if (!isAdmin) {
            for (const key of MASK_UNLESS_ADMIN) {
                if (typeof out[key] === 'string' && out[key])
                    out[key] = maskTail(out[key]);
            }
        }
    }
    for (const key of Object.keys(out)) {
        const v = out[key];
        if (v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)) {
            delete out[key];
        }
    }
    if (!isAdmin && maskBalances) {
        for (const key of BALANCE_FIELDS) {
            if (typeof out[key] === 'number')
                out[key] = null;
        }
    }
    for (const key of Object.keys(out)) {
        out[key] = redactMcpResult(out[key], scopes, maskBalances);
    }
    return out;
}
const RE_IFSC = /\b[A-Z]{4}0[A-Z0-9]{6}\b/g;
const RE_CARD = /\b(?:\d[ -]*?){13,19}\b/g;
const RE_DIGIT_RUN = /\b\d{6,}\b/g;
const RE_PHONE = /\b(?:\+?91[- ]?)?[6-9]\d{9}\b/g;
const RE_UPI_VPA = /\b[\w.-]{2,}@[a-z]{3,}\b/gi;
function keepLast4(match) {
    const digits = match.replace(/\D/g, '');
    return digits.length >= 4 ? `••••${digits.slice(-4)}` : '••••';
}
function redactPii(text) {
    if (!text)
        return text;
    return text
        .replace(RE_IFSC, '[IFSC]')
        .replace(RE_CARD, keepLast4)
        .replace(RE_PHONE, '[PHONE]')
        .replace(RE_UPI_VPA, '[UPI_ID]')
        .replace(RE_DIGIT_RUN, keepLast4);
}
//# sourceMappingURL=redact.js.map