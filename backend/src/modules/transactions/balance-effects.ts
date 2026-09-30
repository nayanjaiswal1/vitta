import { EntityManager } from 'typeorm';
import { Account, Transaction, TransactionType } from '@database/entities';

type BalanceSource = Pick<Transaction, 'type' | 'amount' | 'accountId' | 'transferToAccountId'>;

/**
 * The per-account balance deltas a transaction applies — the single source of truth for every
 * create/update/delete/merge path.
 *
 * - income: +amount on its account
 * - expense: -amount on its account; a negative amount is a refund/cashback, so it adds money back
 * - transfer: one row for the whole movement — -amount on `accountId` (from), +amount on
 *   `transferToAccountId` (to). Paying a credit card from a bank is a transfer, never income.
 */
export function balanceEffects(tx: BalanceSource): Array<[accountId: string, delta: number]> {
  const amount = Number(tx.amount);
  if (tx.type === TransactionType.TRANSFER && tx.transferToAccountId) {
    return [
      [tx.accountId, -amount],
      [tx.transferToAccountId, amount],
    ];
  }
  return [[tx.accountId, tx.type === TransactionType.EXPENSE ? -amount : amount]];
}

/** Applies (`sign` 1) or reverses (`sign` -1) a transaction's balance effects. */
export async function applyBalanceEffects(
  manager: EntityManager,
  tx: BalanceSource,
  sign: 1 | -1,
): Promise<void> {
  const accountRepo = manager.getRepository(Account);
  for (const [accountId, delta] of balanceEffects(tx)) {
    if (delta !== 0) await accountRepo.increment({ id: accountId }, 'balance', sign * delta);
  }
}

/**
 * Amount rule: positive, except an expense may be negative (a refund/cashback credited back
 * against a purchase, which nets it out of spending instead of inflating income).
 */
export function amountError(type: TransactionType, amount: number): string | null {
  if (!Number.isFinite(amount) || amount === 0) return 'Amount must not be zero';
  if (amount < 0 && type !== TransactionType.EXPENSE) {
    return 'Only an expense can have a negative amount (a refund or cashback)';
  }
  return null;
}
