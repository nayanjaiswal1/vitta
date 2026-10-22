import type { ReactNode } from 'react';
import { BarChart3, FileSpreadsheet, FileText, Image, Sparkles, Wand2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';

/** Decorative SVG/icon pieces. All aria-hidden, static; entrance comes from Reveal. */

/** Gentle float for decorative bits; `i` staggers duration and phase so items drift out of sync. */
export const FLOAT = 'motion-safe:animate-float';
export const floatStyle = (i: number) => ({
  animationDuration: `${5 + (i % 4)}s`,
  animationDelay: `-${i * 1.7}s`,
});

const chip = 'flex items-center justify-center rounded-2xl text-series-foreground shadow-md';

/** Paper stack, rupee coin and check badge flanking the statement mock (md and up). */
export function HeroArt() {
  return (
    <Reveal delay={150} className="pointer-events-none absolute inset-0 hidden md:block">
      <div aria-hidden="true" className="relative h-full w-full">
        <svg
          viewBox="0 0 96 112"
          className="absolute -left-2 top-4 h-28 w-24 -rotate-6 motion-safe:animate-float lg:-left-10"
          style={floatStyle(0)}
        >
          <rect x="14" y="6" width="68" height="92" rx="8" className="fill-series-3" />
          <rect x="8" y="12" width="68" height="92" rx="8" className="fill-series-2" />
          <rect
            x="2"
            y="18"
            width="68"
            height="92"
            rx="8"
            className="fill-card stroke-border-strong"
          />
          <g className="stroke-border-strong" strokeWidth="3" strokeLinecap="round">
            <path d="M14 38h44M14 52h36M14 66h44M14 80h28" />
          </g>
        </svg>
        <svg
          viewBox="0 0 80 80"
          className="absolute -right-2 top-10 h-20 w-20 rotate-6 motion-safe:animate-float lg:-right-8"
          style={floatStyle(1)}
        >
          <circle cx="40" cy="40" r="36" className="fill-series-1" />
          <circle
            cx="40"
            cy="40"
            r="28"
            fill="none"
            className="stroke-series-foreground"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d="M28 26h24M28 36h24M32 26c14 0 14 20 0 20l16 14"
            fill="none"
            className="stroke-series-foreground"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          viewBox="0 0 64 64"
          className="absolute -right-1 bottom-24 h-14 w-14 -rotate-6 motion-safe:animate-float lg:-right-6"
          style={floatStyle(2)}
        >
          <path
            d="M32 4l7 6 9-1 3 9 8 5-3 9 3 9-8 5-3 9-9-1-7 6-7-6-9 1-3-9-8-5 3-9-3-9 8-5 3-9 9 1z"
            className="fill-success"
          />
          <path
            d="M20 33l8 8 16-17"
            fill="none"
            className="stroke-series-foreground"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </Reveal>
  );
}

const FILES = [
  { Icon: FileText, label: 'PDF', series: 'bg-series-1' },
  { Icon: FileSpreadsheet, label: 'CSV', series: 'bg-series-2' },
  { Icon: FileSpreadsheet, label: 'XLSX', series: 'bg-series-3' },
  { Icon: Image, label: 'IMG', series: 'bg-series-4' },
] as const;

function ImportArt() {
  return (
    <div className="absolute -bottom-6 -left-4 flex gap-2 sm:-left-8">
      {FILES.map(({ Icon, label, series }, i) => (
        <span
          key={label}
          className={cn(chip, FLOAT, 'h-14 w-12 flex-col gap-0.5 text-xs font-semibold', series)}
          style={{ transform: `rotate(${(i - 1.5) * 4}deg)`, ...floatStyle(i) }}
        >
          <Icon className="h-5 w-5" />
          {label}
        </span>
      ))}
    </div>
  );
}

function AiEditArt() {
  return (
    <>
      <span
        className={cn(chip, FLOAT, 'absolute -right-3 -top-5 h-12 w-12 rounded-full bg-series-1')}
        style={floatStyle(0)}
      >
        <Wand2 className="h-6 w-6" />
      </span>
      <span
        className={cn(chip, FLOAT, 'absolute -left-4 bottom-8 h-9 w-9 rounded-full bg-series-3')}
        style={floatStyle(2)}
      >
        <Sparkles className="h-4 w-4" />
      </span>
      <span
        className={cn(chip, FLOAT, 'absolute -right-5 bottom-2 h-7 w-7 rounded-full bg-series-2')}
        style={floatStyle(3)}
      >
        <Sparkles className="h-3.5 w-3.5" />
      </span>
    </>
  );
}

function PeopleArt() {
  const nodes = [
    { x: 14, y: 46, c: 'fill-series-1' },
    { x: 56, y: 12, c: 'fill-series-2' },
    { x: 100, y: 50, c: 'fill-series-3' },
    { x: 60, y: 78, c: 'fill-series-4' },
  ];
  return (
    <svg
      viewBox="0 0 120 96"
      className={cn(FLOAT, 'absolute -right-4 -top-10 h-24 w-32 sm:-right-8')}
      style={floatStyle(1)}
    >
      <path
        d="M14 46L56 12L100 50L60 78Z M56 12L60 78"
        fill="none"
        className="stroke-primary-foreground"
        strokeWidth="2"
        strokeDasharray="3 4"
      />
      {nodes.map((n) => (
        <circle
          key={n.x}
          cx={n.x}
          cy={n.y}
          r="10"
          className={cn(n.c, 'stroke-primary-foreground')}
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}

function MonthArt() {
  const parts = [
    { d: 150, c: 'stroke-series-1' },
    { d: 90, c: 'stroke-series-2' },
    { d: 50, c: 'stroke-series-3' },
  ];
  let offset = 0;
  return (
    <div
      className={cn(
        FLOAT,
        'absolute -right-3 -top-8 flex items-center gap-2 rounded-2xl border border-border bg-card p-2 shadow-md sm:-right-6',
      )}
      style={floatStyle(2)}
    >
      <svg viewBox="0 0 80 80" className="h-16 w-16 -rotate-90">
        {parts.map((p) => {
          const el = (
            <circle
              key={p.c}
              cx="40"
              cy="40"
              r="28"
              fill="none"
              strokeWidth="12"
              strokeDasharray={`${p.d * 0.58} 999`}
              strokeDashoffset={-offset * 0.58}
              className={p.c}
            />
          );
          offset += p.d;
          return el;
        })}
      </svg>
      <BarChart3 className="h-5 w-5 text-primary" />
    </div>
  );
}

const ARTS = { import: ImportArt, aiEdit: AiEditArt, people: PeopleArt, month: MonthArt } as const;

/** Layers a scene illustration over its mock; art hides below sm so nothing overflows at 360px. */
export function WithArt({ art, children }: { art: keyof typeof ARTS; children: ReactNode }) {
  const Art = ARTS[art];
  return (
    <div className="relative">
      {children}
      <div aria-hidden="true" className="pointer-events-none hidden sm:block">
        <Art />
      </div>
    </div>
  );
}

/** Faint ledger rows behind the final CTA headline. */
export function LedgerLines() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-panel-muted opacity-20"
    >
      <defs>
        <pattern id="cta-rows" width="160" height="40" patternUnits="userSpaceOnUse">
          <path d="M0 39.5H160M110 0V40" fill="none" stroke="currentColor" strokeWidth="1" />
          <rect x="12" y="14" width="64" height="6" rx="3" fill="currentColor" />
          <rect x="120" y="14" width="30" height="6" rx="3" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#cta-rows)" />
    </svg>
  );
}
