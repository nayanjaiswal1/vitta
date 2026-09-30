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

    const payload = buildApplyPayload([{ statement: s, choices: emptyChoices() }]);
    expect(payload.creates).toHaveLength(1);
    expect(payload.updates).toEqual([{ transactionId: 'typo', amount: 250 }]);
    expect(payload.deletes).toEqual([]); // never deleted unless chosen
    expect(payload.reconciledAccountIds).toEqual([]); // "extra" still disagrees
  });

  it('marks the account reconciled when every difference is acted on', () => {
    const choices = { links: {}, selected: { 'app:extra': true } };
    const payload = buildApplyPayload([{ statement: statement(), choices }]);
    expect(payload.deletes).toEqual(['extra']);
    expect(payload.reconciledAccountIds).toEqual(['acc']);
  });

  it('lets the user link a new line to a leftover app transaction, turning it into an update', () => {
    const s = statement();
    const choices = { links: { 3: 'extra' }, selected: {} };
    const items = buildItems(s, choices);
    expect(countKinds(items)).toEqual({ matched: 1, differs: 2, new: 0, missing: 0 });
    expect(linkableApps(items)).toEqual([]);
    expect(buildApplyPayload([{ statement: s, choices }]).updates).toContainEqual({
      transactionId: 'extra',
      amount: 40,
    });
  });

  it('breaking a wrong automatic pair frees the app transaction', () => {
    const items = buildItems(statement(), { links: { 2: null }, selected: {} });
    expect(countKinds(items)).toEqual({ matched: 1, differs: 0, new: 2, missing: 2 });
  });

  it('skips statements without an account and blocks "reconciled" when rows had errors', () => {
    const payload = buildApplyPayload([
      { statement: statement({ account: null }), choices: emptyChoices() },
      {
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
    expect(buildApplyPayload([{ statement: s, choices: emptyChoices() }]).updates).toEqual([
      { transactionId: 'a', date: '2026-09-02', type: 'income' },
    ]);
  });
});
