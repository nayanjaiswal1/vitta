"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.transactionSnapshot = transactionSnapshot;
function transactionSnapshot(t) {
    const date = typeof t.date === 'string' ? t.date.slice(0, 10) : isoDay(t.date);
    return {
        accountId: t.accountId,
        transferToAccountId: t.transferToAccountId,
        type: t.type,
        amount: Number(t.amount),
        date,
    };
}
function isoDay(d) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
