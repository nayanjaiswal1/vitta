import type { ReactNode } from 'react';
import { ArrowDownLeft, Check } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { cn } from '@/lib/utils';
import { SAMPLE_CAPTION } from './mock-parts';
import { useShown } from './Reveal';

const LINES = [
  'UPI/SWIGGY/402183/Food order  -412.00',
  'ACH/ICCL ZERODHA SIP  -5,000.00',
  'NEFT/SALARY OCT  +86,000.00',
] as const;

const SWIGGY = { src: '/logos/merchants/swiggy.svg', name: 'Swiggy' };
const ZERODHA = { src: '/logos/merchants/zerodha.svg', name: 'Zerodha' };
const TILE = 'h-8 w-8 p-1';
const STAGGER_MS = 120;

const slide = (shown: boolean, i: number) => ({
  className: cn(
    'transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none',
    shown ? 'translate-x-0 opacity-100' : 'translate-x-2 opacity-0',
  ),
  style: { transitionDelay: `${i * STAGGER_MS}ms` },
});

function Row({
  i,
  shown,
  icon,
  name,
  tag,
  amount,
  income,
}: {
  i: number;
  shown: boolean;
  icon: ReactNode;
  name: string;
  tag: string;
  amount: string;
  income?: boolean;
}) {
  const s = slide(shown, i);
  return (
    <li className={cn('flex items-center gap-3 py-2', s.className)} style={s.style}>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="mt-0.5 inline-block rounded-full bg-muted px-2 text-xs text-muted-foreground">
          {tag}
        </span>
      </span>
      <span className={cn('amount shrink-0 text-sm', income && 'text-success')}>{amount}</span>
    </li>
  );
}

function FloatChip({
  shown,
  delay,
  className,
  children,
}: {
  shown: boolean;
  delay: number;
  className: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'absolute z-10 flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-lg',
        'transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Statement lines on the left, the matched transactions on the right. */
export function StatementMock() {
  const { ref, shown } = useShown<HTMLDivElement>();
  return (
    <div className="relative mx-auto mt-10 w-full max-w-3xl text-left sm:mt-12">
      <div
        ref={ref}
        role="img"
        aria-label="Sample statement lines matched to three transactions"
        className="rounded-3xl border border-border bg-card p-4 shadow-2xl sm:-rotate-1 sm:p-8"
      >
        <div aria-hidden="true" className="grid items-center gap-4 sm:grid-cols-[1fr_4rem_1fr]">
          <div className="min-w-0 rounded-2xl border border-border p-4">
            <p className="text-sm font-medium">HDFC statement.pdf</p>
            <ul className="mt-3 space-y-3 font-mono text-xs sm:text-sm">
              {LINES.map((l) => (
                <li key={l} className="truncate py-2">
                  {l}
                </li>
              ))}
            </ul>
          </div>
          <svg
            viewBox="0 0 64 120"
            className="hidden h-28 w-full text-border-strong sm:block"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            {[20, 60, 100].map((y) => (
              <path
                key={y}
                d={`M0 ${y} H64`}
                pathLength={1}
                strokeDasharray={1}
                strokeDashoffset={shown ? 0 : 1}
                className="transition-[stroke-dashoffset] duration-500 ease-out motion-reduce:transition-none"
              />
            ))}
          </svg>
          <div className="min-w-0 rounded-2xl border border-border p-4">
            <ul className="divide-y divide-border">
              <Row
                i={0}
                shown={shown}
                icon={<BrandLogo logo={SWIGGY} className={TILE} fallback={null} />}
                name="Swiggy"
                tag="Food"
                amount="-₹412"
              />
              <Row
                i={1}
                shown={shown}
                icon={<BrandLogo logo={ZERODHA} className={TILE} fallback={null} />}
                name="SIP to Zerodha"
                tag="Transfer"
                amount="₹5,000"
              />
              <Row
                i={2}
                shown={shown}
                icon={
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted text-success">
                    <ArrowDownLeft className="h-4 w-4" />
                  </span>
                }
                name="Salary"
                tag="Income"
                amount="+₹86,000"
                income
              />
            </ul>
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs text-foreground">
              <Check className="h-3 w-3" />
              Verified by statement
            </span>
          </div>
        </div>
      </div>
      <FloatChip shown={shown} delay={400} className="-top-4 right-2 sm:right-10">
        Swiggy -₹412 · Food
      </FloatChip>
      <FloatChip shown={shown} delay={550} className="-bottom-2 left-2 sm:-bottom-5 sm:left-10">
        <Check className="h-3 w-3" /> Verified by statement
      </FloatChip>
      <FloatChip shown={shown} delay={700} className="bottom-24 right-2 hidden sm:flex">
        Duplicate kept once
      </FloatChip>
      <p className="mt-6 text-center text-xs text-muted-foreground">{SAMPLE_CAPTION}</p>
    </div>
  );
}
