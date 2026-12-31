import type { ReactNode } from 'react';
import { Check, Loader2, Plug } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CONNECT } from '../content';

const FADE =
  'transition-[opacity,transform] duration-[400ms] ease-out motion-reduce:transition-none';
const hidden = 'translate-y-2 opacity-0 transition-none';

/** Delay style, only while playing, so a replay snaps back to hidden with no fade-out. */
const delay = (play: boolean, ms: number) => (play ? { transitionDelay: `${ms}ms` } : undefined);

/** Fades and lifts a row in at `at` ms; hidden rows keep their space so nothing shifts. */
export function Row({ play, at, children }: { play: boolean; at: number; children: ReactNode }) {
  return (
    <li
      aria-hidden={!play}
      style={delay(play, at)}
      className={cn(play ? cn(FADE, 'translate-y-0 opacity-100') : hidden)}
    >
      {children}
    </li>
  );
}

/** Bubble sized by its full text (invisible), with the typed text laid over it. */
export function UserBubble({
  full,
  slot,
}: {
  full: string;
  slot: (el: HTMLElement | null) => void;
}) {
  return (
    <div className="relative ml-auto w-fit max-w-[85%] rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground">
      <span className="sr-only">{full}</span>
      <span aria-hidden="true" className="invisible block">
        {full}
      </span>
      <span ref={slot} aria-hidden="true" className="absolute inset-x-3 top-2" />
    </div>
  );
}

export function AssistantBubble({ children }: { children: ReactNode }) {
  return <div className="max-w-[90%] rounded-2xl bg-muted px-3 py-2 text-sm">{children}</div>;
}

export function ConnectorChip() {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <span>{CONNECT.connectorKind}</span>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 font-medium text-foreground">
        <Plug aria-hidden="true" className="h-3.5 w-3.5" />
        {CONNECT.connected}
        <Check aria-hidden="true" className="h-3.5 w-3.5 text-success" />
      </span>
    </div>
  );
}

export function ToolRow({
  name,
  args,
  play,
  doneAt,
}: {
  name: string;
  args: string;
  play: boolean;
  doneAt: number;
}) {
  const swap = (shown: boolean) =>
    cn(
      'col-start-1 row-start-1 flex items-center gap-1',
      play ? cn(FADE, shown ? 'opacity-0' : 'opacity-100') : shown ? 'opacity-100' : 'opacity-0',
    );
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border px-3 py-2 text-xs">
      <code className="font-mono font-medium">{name}</code>
      <code className="font-mono text-muted-foreground">{args}</code>
      <span className="ml-auto grid text-muted-foreground">
        <span className={swap(true)} style={delay(play, doneAt)}>
          <Loader2
            aria-hidden="true"
            className="h-3.5 w-3.5 motion-safe:animate-[spin_1s_linear_5]"
          />
          {CONNECT.toolRunning}
        </span>
        <span className={swap(false)} style={delay(play, doneAt)}>
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-success" />
          {CONNECT.toolDone}
        </span>
      </span>
    </div>
  );
}

export function ResultCard() {
  const { card } = CONNECT;
  return (
    <div className="mt-2 rounded-xl border border-border bg-card p-2 text-xs">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">{card.merchant}</span>
        <span className="font-semibold tabular-nums">{card.amount}</span>
      </div>
      <ul className="mt-1 space-y-0.5 text-muted-foreground">
        {card.items.map((it) => (
          <li key={it.name} className="flex justify-between gap-2">
            <span>{it.name}</span>
            <span className="tabular-nums">{it.amount}</span>
          </li>
        ))}
      </ul>
      <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5">{card.category}</span>
    </div>
  );
}

const BAR_AREA = 56;

export function StatsChart() {
  const max = Math.max(...CONNECT.weeks.map((w) => w.value));
  return (
    <div className="mt-2 rounded-xl border border-border bg-card p-2">
      <svg
        role="img"
        aria-label={CONNECT.chartLabel}
        viewBox="0 0 160 72"
        className="h-16 w-full max-w-xs"
      >
        {CONNECT.weeks.map((w, i) => {
          const h = Math.round((w.value / max) * BAR_AREA);
          return (
            <g key={w.label}>
              <rect
                x={10 + i * 38}
                y={BAR_AREA - h}
                width="26"
                height={h}
                rx="4"
                className="fill-series-1"
              />
              <text
                x={23 + i * 38}
                y="69"
                textAnchor="middle"
                fontSize="9"
                className="fill-muted-foreground"
              >
                {w.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="mt-1 text-xs text-muted-foreground">{CONNECT.sample}</p>
    </div>
  );
}
