import { cn } from '@/lib/utils';
import { MockFrame } from './mock-parts';
import { useShown } from './Reveal';

const SEGMENTS = [
  { label: 'Spent', amount: '₹44,720', width: '52%', color: 'bg-series-1' },
  { label: 'Invested', amount: '₹21,500', width: '25%', color: 'bg-series-2' },
  { label: 'Left', amount: '₹19,780', width: '23%', color: 'bg-muted' },
] as const;

/** Salary split into spent, invested and left; the bar grows once in view. */
export function FlowMock() {
  const { ref, shown } = useShown<HTMLDivElement>();
  return (
    <div ref={ref}>
      <MockFrame label="Sample month: 86,000 rupee salary, 52 percent spent, 25 percent invested, 23 percent left, health score 78 of 100">
        <p className="text-sm text-muted-foreground">October salary</p>
        <p className="amount text-xl font-semibold">₹86,000</p>
        <div
          className={cn(
            'mt-4 flex h-3 origin-left overflow-hidden rounded-full border border-border',
            'transition-transform duration-500 ease-out motion-reduce:transition-none',
            shown ? 'scale-x-100' : 'scale-x-0',
          )}
        >
          {SEGMENTS.map((s) => (
            <span key={s.label} style={{ width: s.width }} className={cn('h-full', s.color)} />
          ))}
        </div>
        <ul className="mt-4 space-y-2 text-sm">
          {SEGMENTS.map((s) => (
            <li key={s.label} className="flex items-center gap-2">
              <span className={cn('h-2 w-2 shrink-0 rounded-full border border-border', s.color)} />
              <span className="flex-1">{s.label}</span>
              <span className="amount shrink-0">{s.amount}</span>
            </li>
          ))}
        </ul>
        <span className="mt-4 inline-block rounded-full bg-muted px-3 py-1 text-xs text-foreground">
          Health score 78 / 100
        </span>
      </MockFrame>
    </div>
  );
}
