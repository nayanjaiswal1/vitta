import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { MockFrame, Tick } from './mock-parts';
import { useShown } from './Reveal';

const STEP_MS = 150;
const DIFFS = ['Zerodha SIP', 'Zerodha buy', 'Zerodha top-up'] as const;

function Bubble({
  i,
  shown,
  className,
  children,
}: {
  i: number;
  shown: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div
      style={{ transitionDelay: `${i * STEP_MS}ms` }}
      className={cn(
        'transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Chat where the AI proposes edits as old and new, and asks when unsure. */
export function ChatMock() {
  const { ref, shown } = useShown<HTMLDivElement>();
  return (
    <div ref={ref}>
      <MockFrame
        dark
        label="Sample AI chat: a request to move Zerodha payments, three proposed changes and one question"
      >
        <Bubble
          i={0}
          shown={shown}
          className="ml-auto max-w-xs rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground"
        >
          Move all Zerodha payments to my investment account
        </Bubble>
        <Bubble i={1} shown={shown} className="mt-3 max-w-sm rounded-2xl bg-muted px-3 py-2">
          <p className="text-sm font-medium">3 changes</p>
          <ul className="mt-2 space-y-2 text-xs">
            {DIFFS.map((d) => (
              <li key={d} className="flex items-center gap-2">
                <Tick />
                <span className="min-w-0 flex-1 truncate">Category: Other → Transfer to {d}</span>
              </li>
            ))}
          </ul>
        </Bubble>
        <Bubble i={2} shown={shown} className="mt-3 max-w-sm rounded-2xl bg-muted px-3 py-2">
          <p className="text-sm">Is &apos;Rahul&apos; a friend or a shop?</p>
          <span className="mt-2 block h-8 rounded-lg border border-border-strong" />
        </Bubble>
      </MockFrame>
    </div>
  );
}
