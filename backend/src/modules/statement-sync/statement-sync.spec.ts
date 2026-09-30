import * as xlsx from 'xlsx';
import {
  buildTemplateWorkbook,
  JSON_TEMPLATE,
  parseDate,
  parseStatementFile,
  SHEET_COLUMNS,
  StatementFormatError,
  StatementTx,
} from './statement-format';
import { AppTx, matchStatement } from './statement-matcher';

const json = (data: unknown) => Buffer.from(JSON.stringify(data));

describe('parseStatementFile', () => {
  it('parses the JSON template it hands out', () => {
    const [statement] = parseStatementFile(json(JSON_TEMPLATE), 'x.json');
    expect(statement.account).toEqual({
      name: 'HDFC Savings',
      accountNumberLast4: '1234',
      bankName: 'HDFC Bank',
    });
    expect(statement.transactions).toHaveLength(2);
    expect(statement.errors).toEqual([]);
  });

  it('round-trips the Excel template', () => {
    const [statement] = parseStatementFile(buildTemplateWorkbook(), 'template.xlsx');
    expect(statement.account.name).toBe('HDFC Savings');
    expect(statement.transactions.map((t) => [t.row, t.date, t.amount, t.type])).toEqual([
      [2, '2026-09-01', 349.5, 'expense'],
      [3, '2026-09-03', 85000, 'income'],
    ]);
  });

  it('groups sheet rows into one statement per account', () => {
    const sheet = xlsx.utils.aoa_to_sheet([
      [...SHEET_COLUMNS],
      ['Savings', '', '', '2026-09-01', 'A', 10, 'expense', ''],
      ['Card', '9876', '', '2026-09-02', 'B', 20, 'expense', ''],
      ['Savings', '', '', '2026-09-03', 'C', 30, 'income', ''],
    ]);
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, sheet, 'Transactions');
    const buffer = xlsx.write(book, { type: 'buffer', bookType: 'csv' });

    const statements = parseStatementFile(buffer, 's.csv');
    expect(statements.map((s) => [s.account.name, s.transactions.length])).toEqual([
      ['Savings', 2],
      ['Card', 1],
    ]);
  });

  it('reports bad rows instead of guessing, and keeps the good ones', () => {
    const [statement] = parseStatementFile(
      json({
        statements: [
          {
            account: { name: 'A' },
            transactions: [
              { date: '31/02/2026', description: 'bad date', amount: 5, type: 'expense' },
              { date: '2026-09-01', description: 'no type', amount: 5 },
              { date: '2026-09-01', description: 'negative', amount: '-1,250.00' },
              { date: '2026-09-02', description: 'ok', amount: 7, type: 'credit' },
            ],
          },
        ],
      }),
      's.json',
    );
    expect(statement.errors.map((e) => e.row)).toEqual([1, 2]);
    expect(statement.transactions.map((t) => [t.description, t.amount, t.type])).toEqual([
      ['negative', 1250, 'expense'],
      ['ok', 7, 'income'],
    ]);
  });

  it('rejects unsupported and malformed files', () => {
    expect(() => parseStatementFile(Buffer.from('x'), 's.pdf')).toThrow(StatementFormatError);
    expect(() => parseStatementFile(Buffer.from('{'), 's.json')).toThrow(StatementFormatError);
    expect(() => parseStatementFile(json({ foo: 1 }), 's.json')).toThrow(StatementFormatError);
  });

  it('reads ISO and day-first dates only', () => {
    expect(parseDate('2026-09-05')).toBe('2026-09-05');
    expect(parseDate('05/09/2026')).toBe('2026-09-05');
    expect(parseDate('Sep 5 2026')).toBeNull();
  });
});

describe('matchStatement', () => {
  const stx = (row: number, date: string, amount: number, description: string, extra = {}) =>
    ({ row, date, amount, description, type: 'expense', ...extra }) as StatementTx;
  const atx = (id: string, date: string, amount: number, description: string, extra = {}) =>
    ({ id, date, amount, description, type: 'expense', referenceNumber: null, ...extra }) as AppTx;

  it('pairs the same event even with a noisy bank description and a shifted date', () => {
    const { lines, onlyInApp } = matchStatement(
      [stx(1, '2026-09-02', 349.5, 'UPI/SWIGGY/4123@ybl')],
      [atx('a', '2026-09-01', 349.5, 'Swiggy')],
    );
    expect(lines[0].match?.id).toBe('a');
    expect(onlyInApp).toEqual([]);
  });

  it('pairs a same-day, same-merchant line whose amount differs (typo in the app)', () => {
    const { lines } = matchStatement(
      [stx(1, '2026-09-01', 450, 'Amazon order')],
      [atx('a', '2026-09-01', 405, 'amazon')],
    );
    expect(lines[0].match?.id).toBe('a');
  });

  it('never gives one app transaction to two statement lines', () => {
    const { lines } = matchStatement(
      [stx(1, '2026-09-01', 100, 'Uber'), stx(2, '2026-09-01', 100, 'Uber')],
      [atx('a', '2026-09-01', 100, 'Uber')],
    );
    expect(lines.filter((l) => l.match).length).toBe(1);
  });

  it('prefers the exact candidate when two could match', () => {
    const { lines } = matchStatement(
      [stx(1, '2026-09-05', 100, 'Netflix')],
      [atx('far', '2026-09-02', 100, 'Netflix'), atx('exact', '2026-09-05', 100, 'Netflix')],
    );
    expect(lines[0].match?.id).toBe('exact');
  });

  it('matches on reference number regardless of amount', () => {
    const { lines } = matchStatement(
      [stx(1, '2026-09-01', 99, 'X', { referenceNumber: 'R1' })],
      [atx('a', '2026-09-03', 10, 'Y', { referenceNumber: 'R1' })],
    );
    expect(lines[0].match?.id).toBe('a');
  });

  it('leaves unrelated lines unmatched and only flags app rows inside the statement period', () => {
    const { lines, onlyInApp } = matchStatement(
      [stx(1, '2026-09-01', 10, 'Coffee'), stx(2, '2026-09-10', 20, 'Lunch')],
      [
        atx('inside', '2026-09-05', 500, 'Rent'),
        atx('before', '2026-08-30', 777, 'Old'),
        atx('far', '2026-09-20', 20, 'Lunch'),
      ],
    );
    expect(lines.map((l) => l.match)).toEqual([null, null]);
    expect(onlyInApp.map((a) => a.id)).toEqual(['inside']);
  });
});
