import { enrichStatements } from './statement-enrich';
import { parseStatementFile } from './statement-format';

const file = (people: unknown[], transactions: unknown[]) =>
  Buffer.from(JSON.stringify({ statements: [{ account: { name: 'A' }, transactions }], people }));

describe('statement enrichment', () => {
  it('marks lines paid to a listed person and sets the lend/repay direction from net', () => {
    const [s] = parseStatementFile(
      file(
        [
          { name: 'Asha', net: 5000 },
          { name: 'Ram', net: -300 },
        ],
        [
          { date: '2026-09-01', description: 'Asha', amount: 5000, type: 'expense' },
          { date: '2026-09-02', description: 'Ram', amount: 300, type: 'expense', kind: 'unknown' },
          { date: '2026-09-03', description: 'Ram', amount: 100, type: 'income' },
        ],
      ),
      'a.json',
    );
    expect(s.transactions.map((t) => [t.counterparty, t.kind])).toEqual([
      ['Asha', 'lent'],
      ['Ram', 'repaid_by_me'],
      ['Ram', 'borrowed'],
    ]);
  });

  it('guesses a category for an uncategorised merchant and keeps the AI one', () => {
    const [s] = parseStatementFile(
      file(
        [],
        [
          { date: '2026-09-01', description: 'Flipkart', amount: 285, type: 'expense' },
          {
            date: '2026-09-02',
            description: 'Flipkart',
            amount: 9,
            type: 'expense',
            category: 'Gifts',
          },
          { date: '2026-09-03', description: 'Unknown Shop', amount: 9, type: 'expense' },
        ],
      ),
      'a.json',
    );
    expect(s.transactions.map((t) => t.category)).toEqual(['Shopping', 'Gifts', undefined]);
  });
});

describe('broker payments', () => {
  it('files Indian Clearing Corporation under Investments', () => {
    const [s] = enrichStatements([
      {
        transactions: [
          {
            date: '2026-09-28',
            description: 'Indian Clearing Corporation',
            amount: 5000,
            type: 'expense',
          },
        ],
      },
    ] as any);
    expect(s.transactions[0].category).toBe('Investments');
  });
});
