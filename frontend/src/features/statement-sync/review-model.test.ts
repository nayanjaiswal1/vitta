import { describe, expect, it } from 'vitest';
import type { AppTx, PreviewStatement, StatementTx } from './api';
import {
  buildApplyPayload,
  buildItems,
  countKinds,
  emptyChoices,
  linkableApps,
} from './review-model';

const tx = (
  row: number,
  amount: number,
  date = '2026-09-01',
  type: 'income' | 'expense' = 'expense',
) => ({ row, date, description: `line ${row}`, amount, type }) as StatementTx;
const app = (id: string, amount: number, date = '2026-09-01') =>
  ({ id, date, description: id, amount, type: 'expense', referenceNumber: null }) as AppTx;

const statement = (overrides: Partial<PreviewStatement> = {}): PreviewStatement => ({
  source: { name: 'Savings' },
  account: { id: 'acc', name: 'Savings', type: 'bank', currency: 'INR' },
  matchReason: 'Account name',
  errors: [],
  lines: [
    { tx: tx(1, 100), match: app('same', 100) },
    { tx: tx(2, 250), match: app('typo', 205) },
    { tx: tx(3, 40), match: null },
  ],
  onlyInApp: [app('extra', 999)],
  ...overrides,
});

describe('statement sync review model', () => {
  it('classifies lines and picks safe defaults', () => {
    const s = statement();
    const items = buildItems(s, emptyChoices());
    expect(countKinds(items)).toEqual({ matched: 1, differs: 1, new: 1, missing: 1 });

    const payload = buildApplyPayload([{ index: 0, statement: s, choices: emptyChoices() }]);
    expect(payload.creates).toHaveLength(1);
    expect(payload.updates).toEqual([{ transactionId: 'typo', amount: 250 }]);
    expect(payload.deletes).toEqual([]); // never deleted unless chosen
    expect(payload.reconciledAccountIds).toEqual([]); // "extra" still disagrees
  });

  it('marks the account reconciled when every difference is acted on', () => {
    const choices = { ...emptyChoices(), selected: { 'app:extra': true } };
    const payload = buildApplyPayload([{ index: 0, statement: statement(), choices }]);
    expect(payload.deletes).toEqual(['extra']);
    expect(payload.reconciledAccountIds).toEqual(['acc']);
  });

  it('lets the user link a new line to a leftover app transaction, turning it into an update', () => {
    const s = statement();
    const choices = { ...emptyChoices(), links: { 3: 'extra' } };
    const items = buildItems(s, choices);
    expect(countKinds(items)).toEqual({ matched: 1, differs: 2, new: 0, missing: 0 });
    expect(linkableApps(items)).toEqual([]);
    expect(buildApplyPayload([{ index: 0, statement: s, choices }]).updates).toContainEqual({
      transactionId: 'extra',
      amount: 40,
    });
  });

  it('breaking a wrong automatic pair frees the app transaction', () => {
    const items = buildItems(statement(), { ...emptyChoices(), links: { 2: null } });
    expect(countKinds(items)).toEqual({ matched: 1, differs: 0, new: 2, missing: 2 });
  });

  it('skips statements without an account and blocks "reconciled" when rows had errors', () => {
    const payload = buildApplyPayload([
      { index: 0, statement: statement({ account: null }), choices: emptyChoices() },
      {
        index: 1,
        statement: statement({ onlyInApp: [], errors: [{ row: 9, message: 'bad' }] }),
        choices: emptyChoices(),
      },
    ]);
    expect(payload.creates).toHaveLength(1);
    expect(payload.reconciledAccountIds).toEqual([]);
  });

  it('only sends the fields that actually differ', () => {
    const s = statement({
      lines: [{ tx: tx(1, 100, '2026-09-02', 'income'), match: app('a', 100) }],
      onlyInApp: [],
    });
    expect(
      buildApplyPayload([{ index: 0, statement: s, choices: emptyChoices() }]).updates,
    ).toEqual([{ transactionId: 'a', date: '2026-09-02', type: 'income' }]);
  });

  describe('transfers', () => {
    const bank = statement({
      account: { id: 'bank', name: 'Bank', type: 'bank', currency: 'INR' },
      lines: [
        {
          tx: tx(1, 5000),
          match: null,
          transfer: { accountId: 'card', accountName: 'Card', pair: { statement: 1, row: 7 } },
        },
      ],
      onlyInApp: [],
    });
    const card = statement({
      account: { id: 'card', name: 'Card', type: 'credit_card', currency: 'INR' },
      lines: [
        {
          tx: tx(7, 5000, '2026-09-02', 'income'),
          match: null,
          transfer: { accountId: 'bank', accountName: 'Bank', pair: { statement: 0, row: 1 } },
        },
      ],
      onlyInApp: [],
    });

    it('sends a card payment seen on both statements as ONE transfer', () => {
      const payload = buildApplyPayload([
        { index: 0, statement: bank, choices: emptyChoices() },
        { index: 1, statement: card, choices: emptyChoices() },
      ]);
      expect(payload.creates).toEqual([
        expect.objectContaining({ accountId: 'bank', transferAccountId: 'card', amount: 5000 }),
      ]);
      expect(payload.reconciledAccountIds).toEqual(['bank', 'card']);
    });

    it('sends the receiving side itself when applied on its own', () => {
      const payload = buildApplyPayload([{ index: 1, statement: card, choices: emptyChoices() }]);
      expect(payload.creates).toEqual([
        expect.objectContaining({ accountId: 'card', transferAccountId: 'bank', type: 'income' }),
      ]);
    });

    it('lets the user turn a suggestion off or pick another account', () => {
      const off = buildApplyPayload([
        { index: 0, statement: bank, choices: { ...emptyChoices(), transfers: { 1: null } } },
      ]);
      expect(off.creates[0].transferAccountId).toBeUndefined();

      const other = buildApplyPayload([
        { index: 0, statement: bank, choices: { ...emptyChoices(), transfers: { 1: 'wallet' } } },
      ]);
      expect(other.creates[0]).toMatchObject({ transferAccountId: 'wallet' });
      expect(other.creates[0].existingTransactionId).toBeUndefined();
    });

    it('never "fixes" the direction of an existing transfer', () => {
      const s = statement({
        lines: [
          {
            tx: tx(1, 100, '2026-09-01', 'income'),
            match: { ...app('t', 100), kind: 'transfer' },
          },
        ],
        onlyInApp: [],
      });
      expect(countKinds(buildItems(s, emptyChoices())).matched).toBe(1);
    });
  });
});
