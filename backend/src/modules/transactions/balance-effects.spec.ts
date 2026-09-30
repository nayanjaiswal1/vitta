import { TransactionType } from '@database/entities';
import { amountError, balanceEffects } from './balance-effects';

const tx = (type: TransactionType, amount: number, transferToAccountId: string | null = null) => ({
  type,
  amount,
  accountId: 'bank',
  transferToAccountId,
});

describe('balanceEffects', () => {
  it('moves a credit card payment out of the bank and onto the card, never as income', () => {
    expect(balanceEffects(tx(TransactionType.TRANSFER, 5000, 'card'))).toEqual([
      ['bank', -5000],
      ['card', 5000],
    ]);
  });

  it('adds a refund/cashback (negative expense) back to the account', () => {
    expect(balanceEffects(tx(TransactionType.EXPENSE, -100))).toEqual([['bank', 100]]);
  });

  it('keeps plain income and expense on their own account', () => {
    expect(balanceEffects(tx(TransactionType.INCOME, 80))).toEqual([['bank', 80]]);
    expect(balanceEffects(tx(TransactionType.EXPENSE, 80))).toEqual([['bank', -80]]);
  });
});

describe('amountError', () => {
  it('allows a negative amount only on an expense', () => {
    expect(amountError(TransactionType.EXPENSE, -100)).toBeNull();
    expect(amountError(TransactionType.INCOME, -100)).toMatch(/Only an expense/);
    expect(amountError(TransactionType.TRANSFER, -100)).toMatch(/Only an expense/);
    expect(amountError(TransactionType.EXPENSE, 0)).toMatch(/zero/);
  });
});
