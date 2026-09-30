"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.balanceEffects = balanceEffects;
exports.applyBalanceEffects = applyBalanceEffects;
exports.amountError = amountError;
const entities_1 = require("../../database/entities");
function balanceEffects(tx) {
    const amount = Number(tx.amount);
    if (tx.type === entities_1.TransactionType.TRANSFER && tx.transferToAccountId) {
        return [
            [tx.accountId, -amount],
            [tx.transferToAccountId, amount],
        ];
    }
    return [[tx.accountId, tx.type === entities_1.TransactionType.EXPENSE ? -amount : amount]];
}
async function applyBalanceEffects(manager, tx, sign) {
    const accountRepo = manager.getRepository(entities_1.Account);
    for (const [accountId, delta] of balanceEffects(tx)) {
        if (delta !== 0)
            await accountRepo.increment({ id: accountId }, 'balance', sign * delta);
    }
}
function amountError(type, amount) {
    if (!Number.isFinite(amount) || amount === 0)
        return 'Amount must not be zero';
    if (amount < 0 && type !== entities_1.TransactionType.EXPENSE) {
        return 'Only an expense can have a negative amount (a refund or cashback)';
    }
    return null;
}
