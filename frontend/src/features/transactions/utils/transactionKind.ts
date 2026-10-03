/**
 * How a transaction reads to the user. A refund/cashback is stored as an expense with a negative
 * amount so it nets out of spending; a settlement (money lent/repaid with a person) is never
 * spending, and its sign is its direction (see backend balance-effects.ts).
 */
export type TransactionKind = 'income' | 'expense' | 'transfer' | 'refund' | 'settlement';

export const TRANSACTION_KIND_LABELS: Record<TransactionKind, string> = {
  expense: 'Expense',
  income: 'Income',
  transfer: 'Transfer',
  refund: 'Refund',
  settlement: 'Settlement',
};

export function transactionKind(t: { type: string; amount: number | string }): TransactionKind {
  if (t.type === 'transfer') return 'transfer';
  if (t.type === 'income') return 'income';
  if (t.type === 'settlement') return 'settlement';
  return Number(t.amount) < 0 ? 'refund' : 'expense';
}

/** Money coming in (green) vs going out; a transfer is neither. */
export function isInflow(t: { type: string; amount: number | string }): boolean {
  const kind = transactionKind(t);
  return kind === 'income' || kind === 'refund' || (kind === 'settlement' && Number(t.amount) < 0);
}

/** What a purchase really cost after cashback/refunds linked to it. */
export const netAmount = (t: { amount: number | string; refundedAmount?: number }) =>
  Number(t.amount) - (t.refundedAmount || 0);

/**
 * Form kind + positive amount → the API's type/amount. `received` keeps an edited settlement's
 * direction (money from the person); a new one entered in the form is money paid to them.
 */
export function kindToApi(kind: TransactionKind, amount: number, received = false) {
  const negative = kind === 'refund' || (kind === 'settlement' && received);
  return {
    type: kind === 'refund' ? ('expense' as const) : kind,
    amount: negative ? -Math.abs(amount) : Math.abs(amount),
  };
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
