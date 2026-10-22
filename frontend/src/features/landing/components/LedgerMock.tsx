import { cn } from '@/lib/utils';
import { MockFrame } from './mock-parts';

const MEMBERS = [
  { name: 'You', initials: 'Y', series: 'bg-series-1', balance: 'You get back ₹1,240', owed: true },
  { name: 'Asha', initials: 'A', series: 'bg-series-2', balance: 'Asha owes ₹620', owed: false },
  { name: 'Rahul', initials: 'R', series: 'bg-series-3', balance: 'Rahul owes ₹620', owed: false },
] as const;

/** Group ledger with balances and one settlement. */
export function LedgerMock() {
  return (
    <MockFrame
      accent
      label="Sample group ledger: Goa trip, you get back 1,240 rupees, Asha and Rahul owe 620 each"
    >
      <p className="text-sm font-semibold">Goa trip · 4 people</p>
      <ul className="mt-3 divide-y divide-border">
        {MEMBERS.map((m) => (
          <li key={m.name} className="flex items-center gap-3 py-3">
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-medium text-series-foreground',
                m.series,
              )}
            >
              {m.initials}
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{m.name}</span>
            <span className={cn('amount shrink-0 text-sm', m.owed && 'text-success')}>
              {m.balance}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2 text-sm">
        <span className="min-w-0 truncate">Rahul paid you ₹620</span>
        <span className="shrink-0 text-xs text-muted-foreground">Settlement</span>
      </div>
    </MockFrame>
  );
}
