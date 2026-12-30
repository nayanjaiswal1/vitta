import { EntityManager } from 'typeorm';
import { Account, Transaction, TransactionType } from '@database/entities';
import { round2 } from './line-items';

type BalanceSource = Pick<Transaction, 'type' | 'amount' | 'accountId' | 'transferToAccountId'>;

/**
 * The per-account balance deltas a transaction applies — the single source of truth for every
 * create/update/delete/merge path.
 *
 * - income: +amount on its account
 * - expense: -amount on its account; a negative amount is a refund/cashback, so it adds money back
 * - settlement: same as expense (positive = paid to a person, negative = received from one), but
 *   it is never spending or income — the person's group ledger holds what it means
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
  return [[tx.accountId, tx.type === TransactionType.INCOME ? amount : -amount]];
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
 * against a purchase, which nets it out of spending instead of inflating income) and a
 * settlement is negative when the person paid me.
 */
export function amountError(type: TransactionType, amount: number): string | null {
  if (!Number.isFinite(amount) || amount === 0) return 'Amount must not be zero';
  if (amount < 0 && type !== TransactionType.EXPENSE && type !== TransactionType.SETTLEMENT) {
    return 'Only an expense (refund) or a settlement (money received) can be negative';
  }
  return null;
}

/** What the account's transactions dated after `isoDay` (YYYY-MM-DD) add to its balance. */
export async function balanceEffectAfter(
  manager: EntityManager,
  userId: string,
  accountId: string,
  isoDay: string,
): Promise<number> {
  // `date` is a plain date column, so comparing with the day string has no timezone shift.
  const rows = await manager
    .getRepository(Transaction)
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
  return round2(total);
}

/** The account's balance at the end of `isoDay`, as the app has it now. */
export async function balanceOn(
  manager: EntityManager,
  account: Pick<Account, 'id' | 'userId' | 'balance'>,
  isoDay: string,
): Promise<number> {
  const later = await balanceEffectAfter(manager, account.userId, account.id, isoDay);
  return round2(Number(account.balance) - later);
}

/**
 * Makes the account's balance `amount` at the end of `isoDay` (a statement's closing balance),
 * with every transaction dated after it added on top. Returns the balance before and after,
 * or null when it already matched (or the account isn't the user's).
 */
export async function setBalanceAsOf(
  manager: EntityManager,
  userId: string,
  accountId: string,
  isoDay: string,
  amount: number,
): Promise<{ before: number; after: number } | null> {
  const repo = manager.getRepository(Account);
  const account = await repo.findOne({
    where: { id: accountId, userId },
    select: { id: true, balance: true },
  });
  if (!account) return null;
  const before = Number(account.balance);
  const after = round2(amount + (await balanceEffectAfter(manager, userId, accountId, isoDay)));
  if (Math.abs(after - before) < 0.005) return null;
  await repo.update({ id: accountId, userId }, { balance: after });
  return { before, after };
}
