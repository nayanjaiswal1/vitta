/**
 * How a transaction reads to the user. The API has three types; a refund/cashback is stored as
 * an expense with a negative amount so it nets out of spending (see backend balance-effects.ts).
 */
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'refund';

export const TRANSACTION_KIND_LABELS: Record<TransactionKind, string> = {
  expense: 'Expense',
  income: 'Income',
  transfer: 'Transfer',
  refund: 'Refund',
};

export function transactionKind(t: { type: string; amount: number | string }): TransactionKind {
  if (t.type === 'transfer') return 'transfer';
  if (t.type === 'income') return 'income';
  return Number(t.amount) < 0 ? 'refund' : 'expense';
}

/** Money coming in (green) vs going out; a transfer is neither. */
export const isInflow = (kind: TransactionKind) => kind === 'income' || kind === 'refund';

/** What a purchase really cost after cashback/refunds linked to it. */
export const netAmount = (t: { amount: number | string; refundedAmount?: number }) =>
  Number(t.amount) - (t.refundedAmount || 0);

/** Form kind + positive amount → the API's type/amount. */
export function kindToApi(kind: TransactionKind, amount: number) {
  return kind === 'refund'
    ? { type: 'expense' as const, amount: -Math.abs(amount) }
    : { type: kind, amount: Math.abs(amount) };
}

/** "HDFC → Amex" for a transfer, else the account's name. */
export function accountLabel(
  t: { type: string; accountId: string; transferToAccountId?: string | null },
  nameOf: (accountId: string) => string,
): string {
  return t.type === 'transfer' && t.transferToAccountId
    ? `${nameOf(t.accountId)} → ${nameOf(t.transferToAccountId)}`
    : nameOf(t.accountId);
}
