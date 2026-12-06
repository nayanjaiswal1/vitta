import * as xlsx from 'xlsx';
import {
  buildTemplateWorkbook,
  isCardBillPayment,
  JSON_TEMPLATE,
  parseAmount,
  parseDate,
  parseStatementFile,
  parseTime,
  SHEET_COLUMNS,
  StatementFormatError,
  StatementTx,
} from './statement-format';
import { AppTx, matchStatement } from './statement-matcher';
import { suggestPeople } from './statement-sync.service';

const json = (data: unknown) => Buffer.from(JSON.stringify(data));

describe('parseStatementFile', () => {
  it('parses the JSON template it hands out', () => {
    const [statement] = parseStatementFile(json(JSON_TEMPLATE), 'x.json');
    expect(statement.account).toEqual({
      name: 'HDFC Savings',
      accountNumberLast4: '1234',
      bankName: 'HDFC Bank',
      type: 'bank',
      currency: 'INR',
      closingBalance: 71651.5,
      closingDate: '2026-09-30',
    });
    expect(statement.transactions).toHaveLength(3);
    // Invoice items stay structured (they become line items), never text in notes.
    expect(statement.transactions[2]).toMatchObject({
      referenceNumber: 'INV-20931',
      items: [
        { description: 'Headphones', quantity: 1, amount: 10999, category: 'Electronics' },
        { description: 'USB cable', quantity: 2, amount: 800, category: 'Electronics' },
        { description: 'GST', amount: 1200, category: 'Taxes' },
      ],
    });
    expect(statement.transactions[2].notes).toBeUndefined();
    expect(statement.errors).toEqual([]);
  });

  it('rejects a row whose items are unusable instead of guessing a split', () => {
    const [statement] = parseStatementFile(
      json({
        statements: [
          {
            account: { name: 'A' },
            transactions: [
              { date: '2026-09-01', description: 'x', amount: 5, type: 'expense', items: 'a, b' },
              {
                date: '2026-09-01',
                description: 'y',
                amount: 5,
                type: 'expense',
                items: [{ description: 'no amount' }],
              },
            ],
          },
        ],
      }),
      's.json',
    );
    expect(statement.transactions).toEqual([]);
    expect(statement.errors.map((e) => e.row)).toEqual([1, 2]);
  });

  it('round-trips the Excel template', () => {
    const [statement] = parseStatementFile(buildTemplateWorkbook(), 'template.xlsx');
    expect(statement.account.name).toBe('HDFC Savings');
    expect(statement.transactions.map((t) => [t.row, t.date, t.amount, t.type])).toEqual([
      [2, '2026-09-01', 349.5, 'expense'],
      [3, '2026-09-03', 85000, 'income'],
      [4, '2026-09-05', 12999, 'expense'],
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

  it('accepts an AI reply wrapped in a code fence, or a single bare statement', () => {
    const body = JSON.stringify({
      account: { name: 'A', type: 'Credit Card', currency: 'inr', openingBalance: '(1,000)' },
      transactions: [{ date: '2026-09-01', description: 'x', amount: 5, type: 'debit' }],
    });
    const fence = '`'.repeat(3);
    const [statement] = parseStatementFile(
      Buffer.from(`Here is your JSON:\n${fence}json\n${body}\n${fence}\nLet me know!`),
      'reply.json',
    );
    expect(statement.account).toMatchObject({
      type: 'card',
      currency: 'INR',
      openingBalance: -1000,
    });
    expect(statement.transactions).toHaveLength(1);
  });

  it('survives junk values instead of crashing or storing them', () => {
    const tx = (description: string, extra: Record<string, unknown> = {}) => ({
      date: '2026-09-01',
      description,
      amount: 5,
      type: 'expense',
      ...extra,
    });
    const [statement, noList] = parseStatementFile(
      json({
        statements: [
          {
            account: { name: { evil: true }, accountNumberLast4: 'XXXX-9876', currency: 'rupees' },
            transactions: [
              null,
              'text',
              tx('a\u0000b\n  c'),
              tx('future', { date: '2999-01-01' }),
              tx('huge', { amount: 1e15 }),
              tx('nan', { amount: '1.2.3' }),
              tx('d', { referenceNumber: 'R' }),
              tx('d', { referenceNumber: 'R' }),
            ],
          },
          { account: { name: 'no list' } },
        ],
      }),
      's.json',
    );
    expect(statement.account).toEqual({
      name: undefined,
      accountNumberLast4: '9876',
      bankName: undefined,
    });
    expect(statement.transactions.map((t) => t.description)).toEqual(['a b c', 'd']);
    expect(statement.errors.map((e) => e.row)).toEqual([1, 2, 4, 5, 6, 8]);
    expect(noList.errors).toHaveLength(1);
  });

  it('reads debit/credit columns from bank-style sheets', () => {
    const sheet = xlsx.utils.aoa_to_sheet([
      ['Account Name', 'Date', 'Narration', 'Debit', 'Credit'],
      ['Savings', '2026-09-01', 'ATM', '500', ''],
      ['Savings', '2026-09-02', 'NEFT IN', '', '1,200.50'],
    ]);
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, sheet, 'Sheet1');
    const [statement] = parseStatementFile(
      xlsx.write(book, { type: 'buffer', bookType: 'xlsx' }),
      'bank.xlsx',
    );
    expect(statement.transactions.map((t) => [t.description, t.amount, t.type])).toEqual([
      ['ATM', 500, 'expense'],
      ['NEFT IN', 1200.5, 'income'],
    ]);
  });

  it('parses accounting-style amounts', () => {
    expect(parseAmount('(1,250.00)')).toBe(-1250);
    expect(parseAmount('₹1,250.00 Dr')).toBe(-1250);
    expect(parseAmount('1,250.00 Cr')).toBe(1250);
    expect(parseAmount('abc')).toBeNull();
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

  it('reads a time column or a time printed with the date', () => {
    expect(parseDate('28/11/2026 14:32')).toBe('2026-11-28');
    expect(parseTime('28/11/2026 14:32')).toBe('14:32');
    expect(parseTime('2:05 PM')).toBe('14:05');
    expect(parseTime('12:10 am')).toBe('00:10');
    expect(parseTime('09:15:30')).toBe('09:15:30');
    expect(parseTime('2026-11-28')).toBeNull();
    expect(parseTime('25:00')).toBeNull();
    const statements = parseStatementFile(
      json({
        statements: [
          {
            account: { name: 'HDFC' },
            transactions: [
              {
                date: '2026-11-28',
                time: '14:32',
                description: 'UPI',
                amount: 10,
                type: 'expense',
              },
            ],
          },
        ],
      }),
      's.json',
    );
    expect(statements[0].transactions[0].time).toBe('14:32');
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

describe('card bill and people detection', () => {
  it('treats CRED / card-bill lines as card payments, not CRED Gold', () => {
    expect(isCardBillPayment('CRED')).toBe(true);
    expect(isCardBillPayment('UPI/123/CRED Club/credit card bill')).toBe(true);
    expect(isCardBillPayment('CRED GOLD')).toBe(false);
    expect(isCardBillPayment('Swiggy')).toBe(false);
  });

  it('suggests a person only when paid repeatedly with different amounts', () => {
    const line = (description: string, amount: number, type: 'income' | 'expense') =>
      ({ tx: { description, amount, type, row: amount } }) as never;
    const people = suggestPeople([
      {
        lines: [
          line('UPI 371158173958/CBIN/Mr RAMKISHOR So/Paym', 5000, 'income'),
          line('Ramkishor', 6020, 'income'),
          line('Google', 199, 'expense'),
          line('Google', 99, 'expense'),
          line('Anand', 5800, 'income'),
        ],
      },
    ]);
    expect(people).toEqual([
      {
        name: 'RAMKISHOR So',
        count: 2,
        net: 11020,
        rows: [
          { statement: 0, row: 5000 },
          { statement: 0, row: 6020 },
        ],
      },
    ]);
  });
});
