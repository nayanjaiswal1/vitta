"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.detectTransactionSubType = detectTransactionSubType;
const SUB_TYPE_PATTERNS = [
    { subType: 'upi', pattern: /\bUPI\b/i },
    { subType: 'neft', pattern: /\bNEFT\b/i },
    { subType: 'rtgs', pattern: /\bRTGS\b/i },
    { subType: 'imps', pattern: /\bIMPS\b/i },
    { subType: 'nach', pattern: /\bNACH\b/i },
    { subType: 'ecs', pattern: /\bECS\b/i },
    { subType: 'cheque', pattern: /\b(?:CHEQUE|CHQ)\b/i },
    { subType: 'cash', pattern: /\b(?:CASH\s*(?:DEP|WDL|WITHDRAWAL|DEPOSIT)|ATM)\b/i },
];
const UPI_REF_PATTERN = /UPI[/-](\d{10,14})/i;
const VPA_PATTERN = /([\w.-]+@[\w]+)/;
function detectTransactionSubType(description) {
    const info = {};
    for (const { subType, pattern } of SUB_TYPE_PATTERNS) {
        if (pattern.test(description)) {
            info.subType = subType;
            break;
        }
    }
    const refMatch = description.match(UPI_REF_PATTERN);
    if (refMatch) {
        info.upiReferenceId = refMatch[1];
    }
    const vpaMatch = description.match(VPA_PATTERN);
    if (vpaMatch) {
        info.vpa = vpaMatch[1];
    }
    return info;
}
//# sourceMappingURL=statement-subtype-utils.js.map