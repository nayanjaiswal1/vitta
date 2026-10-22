import { cn } from '@/lib/utils';
import { BENTO } from '../content';
import { Reveal } from './Reveal';

const MAX_DELAY_MS = 300;
const STAGGER_MS = 50;
const CHIPS = [
  'bg-series-1',
  'bg-series-2',
  'bg-series-3',
  'bg-series-4',
  'bg-series-5',
  'bg-series-6',
];

const TONE = {
  dark: {
    card: 'border-panel-border bg-panel text-panel-foreground',
    body: 'text-panel-foreground',
    chip: 'bg-primary text-primary-foreground',
  },
  accent: {
    card: 'border-primary bg-primary text-primary-foreground',
    body: 'text-primary-foreground',
    chip: 'bg-primary-foreground text-primary',
  },
} as const;

export function Bento() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="mx-auto max-w-4xl scroll-mt-14 px-4 py-12 sm:py-16"
    >
      <Reveal className="text-center">
        <h2
          id="features-title"
          className="text-balance text-2xl font-bold tracking-tight sm:text-3xl"
        >
          {BENTO.title}
        </h2>
        <p className="mt-4 text-base text-foreground">{BENTO.sub}</p>
      </Reveal>
      <ul className="mt-12 grid grid-flow-dense gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BENTO.tiles.map((t, i) => {
          const tone = 'tone' in t ? TONE[t.tone] : null;
          return (
            <li key={t.title} className={cn('py-0.5', 'span' in t && t.span)}>
              <Reveal className="h-full" delay={Math.min(i * STAGGER_MS, MAX_DELAY_MS)}>
                <article
                  className={cn(
                    'h-full rounded-2xl border p-6',
                    tone ? tone.card : 'border-border bg-card',
                  )}
                >
                  <span
                    className={cn(
                      'flex items-center justify-center rounded-xl',
                      'h-10 w-10',
                      tone ? tone.chip : cn(CHIPS[i % CHIPS.length], 'text-series-foreground'),
                    )}
                  >
                    <t.icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <h3
                    className={cn(
                      'mt-4 font-semibold',
                      'text-base',
                      tone ? tone.body : 'text-foreground',
                    )}
                  >
                    {t.title}
                  </h3>
                  <p className={cn('mt-2', 'text-sm', tone ? tone.body : 'text-foreground')}>
                    {t.body}
                  </p>
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
