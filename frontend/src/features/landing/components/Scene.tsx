import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Reveal } from './Reveal';

type Tone = 'light' | 'dark' | 'accent';

interface SceneProps {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  facts: readonly string[];
  tone: Tone;
  /** Which side the visual sits on from `lg` up. */
  side: 'left' | 'right';
  visual: ReactNode;
}

const PANEL: Record<Tone, string> = {
  light: 'border-border bg-card text-card-foreground shadow-sm',
  dark: 'border-panel-border bg-panel text-panel-foreground',
  accent: 'border-primary bg-primary text-primary-foreground',
};
const EYEBROW: Record<Tone, string> = {
  light: 'text-primary',
  dark: 'text-panel-muted',
  accent: 'text-primary-foreground',
};
const BODY: Record<Tone, string> = {
  light: 'text-foreground',
  dark: 'text-panel-foreground',
  accent: 'text-primary-foreground',
};
const CHECK: Record<Tone, string> = {
  light: 'text-primary',
  dark: 'text-panel-foreground',
  accent: 'text-primary-foreground',
};

/** One idea per inset panel: eyebrow, headline, paragraph, three facts, one big overlapping visual. */
export function Scene({ id, eyebrow, title, body, facts, tone, side, visual }: SceneProps) {
  const left = side === 'left';
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-14 overflow-x-clip py-6 sm:py-8"
    >
      <div
        className={cn(
          'my-0.5 mx-4 rounded-3xl border p-6 sm:mx-6 sm:p-8 lg:mx-auto lg:max-w-4xl',
          PANEL[tone],
        )}
      >
        <div
          className={cn(
            'grid items-center gap-8 text-center lg:gap-10 lg:text-left',
            left ? 'lg:grid-cols-[7fr_5fr]' : 'lg:grid-cols-[5fr_7fr]',
          )}
        >
          <Reveal className={cn(left && 'lg:order-2')}>
            <p className={cn('text-sm font-semibold', EYEBROW[tone])}>{eyebrow}</p>
            <h2
              id={`${id}-title`}
              className={cn(
                'mt-2 text-balance text-2xl font-bold tracking-tight sm:text-3xl',
                BODY[tone],
              )}
            >
              {title}
            </h2>
            <p className={cn('mt-4 text-base', BODY[tone])}>{body}</p>
            <ul className="mt-6 inline-block space-y-2 text-left text-sm">
              {facts.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check
                    aria-hidden="true"
                    className={cn('mt-0.5 h-4 w-4 shrink-0', CHECK[tone])}
                  />
                  {f}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal
            delay={80}
            className={cn(
              left ? 'lg:order-1 lg:-ml-6 xl:-ml-12' : 'lg:-mr-6 xl:-mr-12',
              left ? 'lg:-rotate-1' : 'lg:rotate-1',
            )}
          >
            {visual}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
