import { describe, expect, it } from 'vitest';
import { buildAiBulkPrompt, parseAiBulkResponse } from './ai-bulk-edit';

const txs = [
  {
    id: 'a',
    version: 2,
    date: '2026-09-01T00:00:00Z',
    type: 'expense',
    amount: 250,
    description: 'DMART, Pune',
    categoryName: null,
  },
  { id: 'b', version: 1, date: '2026-09-02', type: 'expense', amount: 99, description: 'Netflix' },
  { id: 'c', date: '2026-09-02', type: 'expense', amount: 99, description: 'Netflix' },
];

describe('ai bulk edit', () => {
  it('exports short refs and quotes cells containing commas', () => {
    const prompt = buildAiBulkPrompt(txs, ['Food'], 'categorise');
    expect(prompt).toContain('1,2026-09-01,expense,250,"DMART, Pune",,');
    expect(prompt).not.toContain('"a"');
  });

  it('maps refs back to ids, keeps only editable fields, delete wins over update', () => {
    const reply =
      'Sure!\n{"update":[{"ref":1,"category":"Groceries","userId":"x"},{"ref":3,"notes":"dup"},{"ref":9,"notes":"?"}],"delete":[3]}';
    const plan = parseAiBulkResponse(reply, txs);
    expect(plan.updates).toEqual([
      { id: 'a', version: 2, source: txs[0], fields: { category: 'Groceries' } },
    ]);
    expect(plan.deletes.map((d) => d.id)).toEqual(['c']);
    expect(plan.unknownRefs).toEqual([9]);
  });

  it('rejects a reply without JSON', () => {
    expect(() => parseAiBulkResponse('no idea', txs)).toThrow();
  });
});
