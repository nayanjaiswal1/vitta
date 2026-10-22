import { cn } from '@/lib/utils';
import { MockFrame, Tick } from './mock-parts';

const PILLS = ['Matched 42', 'Differs 2', 'New 5'] as const;

function Chip({ children, className }: { children: string; className?: string }) {
  return <span className={cn('rounded-full px-2 py-0.5 text-xs', className)}>{children}</span>;
}

/** Review screen: matched, differing and new rows before apply. */
export function ReviewMock() {
  return (
    <MockFrame label="Sample import review: 42 matched, 2 differ, 5 new, 7 changes ready to apply">
      <div className="flex flex-wrap gap-2">
        {PILLS.map((p, i) => (
          <span
            key={p}
            className={cn(
              'rounded-full px-3 py-1 text-xs font-medium',
              i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
            )}
          >
            {p}
          </span>
        ))}
      </div>
      <ul className="mt-3 divide-y divide-border text-sm">
        <li className="flex items-center gap-3 py-3">
          <span className="min-w-0 flex-1 truncate">Swiggy</span>
          <Chip className="bg-muted text-muted-foreground">Matched</Chip>
          <span className="amount shrink-0">-₹412</span>
        </li>
        <li className="flex items-center gap-3 py-3">
          <span className="min-w-0 flex-1 truncate">Electricity</span>
          <Chip className="bg-muted text-foreground">Differs</Chip>
          <span className="amount shrink-0">
            <span className="text-muted-foreground line-through">₹1,180</span> → ₹1,240
          </span>
        </li>
        <li className="flex items-center gap-3 py-3">
          <Tick />
          <span className="min-w-0 flex-1 truncate">Metro recharge</span>
          <Chip className="bg-muted text-foreground">New</Chip>
          <span className="amount shrink-0">-₹500</span>
        </li>
      </ul>
      <div className="mt-3 flex justify-end border-t border-border pt-3">
        <span className="rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
          Apply 7 changes
        </span>
      </div>
    </MockFrame>
  );
}
