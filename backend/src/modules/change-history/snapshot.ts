import { Transaction } from '@database/entities';

/**
 * The transaction fields a batch change may overwrite — enough to put a row back as it was.
 * Kept free of Nest imports: TransactionsService uses it, and ChangeHistoryService injects
 * TransactionsService, so it must not live in change-history.service.ts (circular import).
 */
export function transactionSnapshot(
  t: Pick<Transaction, 'accountId' | 'transferToAccountId' | 'type' | 'amount' | 'date'>,
): Record<string, unknown> {
  const date =
    typeof t.date === 'string' ? (t.date as string).slice(0, 10) : isoDay(t.date as Date);
  return {
    accountId: t.accountId,
    transferToAccountId: t.transferToAccountId,
    type: t.type,
    amount: Number(t.amount),
    date,
  };
}

function isoDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
