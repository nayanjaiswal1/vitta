import { buildLineItems, CHARGES_LINE, fitLineItemsToTotal, readLineItems } from './line-items';

const FOOD = 'f0000000-0000-4000-8000-000000000001';
const MINE = 'a0000000-0000-4000-8000-000000000002';
const BUILTIN = 'b0000000-0000-4000-8000-000000000003';

const manager = (categories: { id: string; name: string; userId: string | null }[]) =>
  ({ getRepository: () => ({ find: jest.fn(async () => categories) }) }) as any;

describe('line items', () => {
  it('keeps the AI product details and drops values outside the vocabulary', () => {
    const [milk, junk] = readLineItems([
      {
        name: 'MILK 1L',
        price: 68,
        product: ' Amul Taaza Milk 1L ',
        unit: '1 L',
        icon: 'Milk',
        repeat: 'regular',
      },
      { name: 'X', price: 5, icon: 'NotAnIcon', repeat: 'sometimes' },
    ]);
    expect(milk).toMatchObject({
      product: 'Amul Taaza Milk 1L',
      unit: '1 L',
      icon: 'Milk',
      repeat: 'regular',
    });
    expect(junk.icon).toBeUndefined();
    expect(junk.repeat).toBeUndefined();
  });

  it('reads any extractor shape and drops items without an amount', () => {
    expect(
      readLineItems([
        { name: 'Milk', price: 40, qty: 2 },
        { description: 'Bread', amount: '35.5', category: ' Food ' },
        { description: 'Free sample', amount: 0 },
        { description: 'Bad id', amount: 5, categoryId: 'not-a-uuid' },
        'junk',
      ]),
    ).toEqual([
      { description: 'Milk', amount: 40, quantity: 2 },
      { description: 'Bread', amount: 35.5, category: 'Food' },
      { description: 'Bad id', amount: 5 },
    ]);
  });

  it('adds a charges line when items fall short of the total (tax, delivery)', () => {
    expect(fitLineItemsToTotal([{ description: 'A', amount: 100 }], 118)).toEqual([
      { description: 'A', amount: 100 },
      { description: CHARGES_LINE, amount: 18, repeat: 'charge' },
    ]);
  });

  it('spreads a discount across items so they still add up exactly', () => {
    const fitted = fitLineItemsToTotal(
      [
        { description: 'A', amount: 100 },
        { description: 'B', amount: 50 },
        { description: 'C', amount: 50 },
      ],
      133.33,
    );
    expect(fitted.reduce((s, i) => s + i.amount, 0)).toBeCloseTo(133.33, 2);
    expect(fitted.map((i) => i.description)).toEqual(['A', 'B', 'C']);
  });

  it('gives no items for a refund or an empty list', () => {
    expect(fitLineItemsToTotal([{ description: 'A', amount: 5 }], -5)).toEqual([]);
    expect(fitLineItemsToTotal([], 10)).toEqual([]);
  });

  it('resolves category names, preferring the user’s own, and leaves unknown ones blank', async () => {
    const items = await buildLineItems(
      manager([
        { id: BUILTIN, name: 'Groceries', userId: null },
        { id: MINE, name: 'groceries', userId: 'user' },
        { id: FOOD, name: 'Food & Dining', userId: null },
      ]),
      'user',
      [
        { description: 'Milk', amount: 40, category: 'GROCERIES' },
        { description: 'Lunch', amount: 60, category: 'food and dining' },
        { description: 'Pen', amount: 10, category: 'Stationery' },
      ],
      110,
    );
    expect(items).toEqual([
      { description: 'Milk', amount: 40, categoryId: MINE },
      { description: 'Lunch', amount: 60, categoryId: FOOD },
      { description: 'Pen', amount: 10 },
    ]);
  });
});
