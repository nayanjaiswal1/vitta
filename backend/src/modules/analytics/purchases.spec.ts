import { buildPurchases, itemKey, PurchaseLine } from './purchases';

const line = (
  description: string,
  date: string,
  amount = 100,
  quantity = 1,
  extra: Partial<PurchaseLine> = {},
): PurchaseLine => ({ description, amount, quantity, date, merchant: 'Amazon', ...extra });

describe('buildPurchases', () => {
  it('groups spelling variants and finds the interval, next date and status', () => {
    const [item] = buildPurchases(
      [
        line('Amazon — Detergent (1kg)', '2026-09-01', 200),
        line('amazon detergent 1kg', '2026-10-01', 200),
        line('Amazon - Detergent 1kg', '2026-10-31', 240),
      ],
      '2026-11-10',
    );
    expect(item.timesBought).toBe(3);
    expect(item.due).toEqual({
      everyDays: 30,
      nextDate: '2026-11-30',
      daysUntil: 20,
      status: 'later',
    });
    expect(item.priceChangePct).toBe(20);
    expect(item.history.map((h) => h.date)).toEqual(['2026-10-31', '2026-10-01', '2026-09-01']);
  });

  it('groups by the AI product name across shops and places, and finds the cheapest', () => {
    const items = buildPurchases(
      [
        line('MILK TAAZA 1L', '2026-11-01', 68, 1, {
          product: 'Amul Taaza Milk 1L',
          merchant: 'DMart',
          location: 'Baner',
          icon: 'Milk',
          category: 'Groceries',
        }),
        line('Amul taaza', '2026-11-04', 140, 2, {
          product: 'Amul Taaza Milk 1L',
          merchant: 'Zepto',
          location: 'Wakad',
        }),
        line('Amul Taaza Milk 1L', '2026-11-05', 62, 1, {
          product: 'Amul Taaza Milk 1L',
          merchant: 'Reliance',
          seen: true,
          noteId: 'n1',
        }),
      ],
      '2026-11-06',
    );
    expect(items).toHaveLength(1);
    const [milk] = items;
    expect(milk).toMatchObject({
      name: 'Amul Taaza Milk 1L',
      icon: 'Milk',
      category: 'Groceries',
      timesBought: 2, // the noted price is not a purchase
      lastPrice: 62,
    });
    expect(milk.history[1]).toMatchObject({ unitPrice: 70, quantity: 2, total: 140 });
    expect(milk.cheapest).toMatchObject({ merchant: 'Reliance', unitPrice: 62, seen: true });
  });

  it('leaves out charges, predicts nothing for one-off items, and lists single buys', () => {
    const items = buildPurchases(
      [
        line('GST', '2026-11-01', 50, 1, { repeat: 'charge' }),
        line('Handling fee', '2026-11-01', 12), // saved without the 'charge' mark
        line('Tax & other charges', '2026-11-01', 5),
        line('Headphones', '2026-10-01', 9000, 1, { repeat: 'once' }),
        line('Headphones', '2026-11-01', 9000, 1, { repeat: 'once' }),
        line('Lamp', '2026-11-02'),
      ],
      '2026-11-10',
    );
    expect(items.map((i) => i.key)).toEqual(['lamp', 'headphones']);
    expect(items.every((i) => i.due === null)).toBe(true);
  });

  it('puts overdue items first and prices per unit', () => {
    const items = buildPurchases(
      [
        line('Milk', '2026-11-01'),
        line('Milk', '2026-11-03'),
        line('Soap', '2026-10-01'),
        line('Soap', '2026-10-11'),
        line('Eggs', '2026-11-01', 300, 3),
        line('Eggs', '2026-11-08', 200, 2),
      ],
      '2026-11-10',
    );
    expect(items[0].key).toBe('soap');
    expect(items[0].due?.status).toBe('overdue');
    expect(items.find((i) => i.key === 'eggs')?.lastPrice).toBe(100);
    expect(itemKey('  A—B!! ')).toBe('a b');
  });
});
