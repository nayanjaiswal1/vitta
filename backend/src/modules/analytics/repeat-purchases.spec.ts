import { buildRepeatPurchases, itemKey } from './repeat-purchases';

const line = (description: string, date: string, amount = 100, quantity = 1) => ({
  description,
  amount,
  quantity,
  date,
  merchant: 'Amazon',
});

describe('buildRepeatPurchases', () => {
  it('groups spelling variants and finds the interval, next date and status', () => {
    const [item] = buildRepeatPurchases(
      [
        line('Amazon — Detergent (1kg)', '2026-09-01', 200),
        line('amazon detergent 1kg', '2026-10-01', 200),
        line('Amazon - Detergent 1kg', '2026-10-31', 240),
      ],
      '2026-11-10',
    );
    expect(item.timesBought).toBe(3);
    expect(item.everyDays).toBe(30);
    expect(item.nextDate).toBe('2026-11-30');
    expect(item.daysUntil).toBe(20);
    expect(item.status).toBe('later');
    expect(item.priceChangePct).toBe(20);
    expect(item.history.map((h) => h.date)).toEqual(['2026-10-31', '2026-10-01', '2026-09-01']);
  });

  it('marks overdue and sorts overdue first; ignores one-off and same-day buys', () => {
    const items = buildRepeatPurchases(
      [
        line('Milk', '2026-11-01'),
        line('Milk', '2026-11-03'),
        line('Soap', '2026-10-01'),
        line('Soap', '2026-10-11'),
        line('Lamp', '2026-10-01'),
        line('Pen', '2026-11-01'),
        line('Pen', '2026-11-01'),
      ],
      '2026-11-10',
    );
    expect(items.map((i) => i.key)).toEqual(['soap', 'milk']);
    expect(items[0].status).toBe('overdue');
  });

  it('prices per unit', () => {
    const [item] = buildRepeatPurchases(
      [line('Eggs', '2026-11-01', 300, 3), line('Eggs', '2026-11-08', 200, 2)],
      '2026-11-09',
    );
    expect(item.lastPrice).toBe(100);
    expect(itemKey('  A—B!! ')).toBe('a b');
  });
});
