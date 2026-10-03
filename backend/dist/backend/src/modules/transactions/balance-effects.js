"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.balanceEffects = balanceEffects;
exports.applyBalanceEffects = applyBalanceEffects;
exports.amountError = amountError;
exports.balanceEffectAfter = balanceEffectAfter;
exports.balanceOn = balanceOn;
exports.setBalanceAsOf = setBalanceAsOf;
const entities_1 = require("../../database/entities");
const line_items_1 = require("./line-items");
function balanceEffects(tx) {
    const amount = Number(tx.amount);
    if (tx.type === entities_1.TransactionType.TRANSFER && tx.transferToAccountId) {
        return [
            [tx.accountId, -amount],
            [tx.transferToAccountId, amount],
        ];
    }
    return [[tx.accountId, tx.type === entities_1.TransactionType.INCOME ? amount : -amount]];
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
    if (amount < 0 && type !== entities_1.TransactionType.EXPENSE && type !== entities_1.TransactionType.SETTLEMENT) {
        return 'Only an expense (refund) or a settlement (money received) can be negative';
    }
    return null;
}
async function balanceEffectAfter(manager, userId, accountId, isoDay) {
    const rows = await manager
        .getRepository(entities_1.Transaction)
        .createQueryBuilder('t')
        .select(['t.id', 't.type', 't.amount', 't.accountId', 't.transferToAccountId'])
        .where('t.userId = :userId AND t.mergedIntoId IS NULL AND t.date > :isoDay', {
        userId,
        isoDay,
    })
        .andWhere('(t.accountId = :accountId OR t.transferToAccountId = :accountId)', { accountId })
        .getMany();
    const total = rows
        .flatMap(balanceEffects)
        .reduce((sum, [id, delta]) => (id === accountId ? sum + delta : sum), 0);
    return (0, line_items_1.round2)(total);
}
async function balanceOn(manager, account, isoDay) {
    const later = await balanceEffectAfter(manager, account.userId, account.id, isoDay);
    return (0, line_items_1.round2)(Number(account.balance) - later);
}
async function setBalanceAsOf(manager, userId, accountId, isoDay, amount) {
    const repo = manager.getRepository(entities_1.Account);
    const account = await repo.findOne({
        where: { id: accountId, userId },
        select: ['id', 'balance'],
    });
    if (!account)
        return null;
    const before = Number(account.balance);
    const after = (0, line_items_1.round2)(amount + (await balanceEffectAfter(manager, userId, accountId, isoDay)));
    if (Math.abs(after - before) < 0.005)
        return null;
    await repo.update({ id: accountId, userId }, { balance: after });
    return { before, after };
}
