import { Link } from 'react-router-dom';
import { buttonVariants } from '@/design-system';
import { cn } from '@/lib/utils';
import { FINAL, HERO, ROUTES } from '../content';
import { LedgerLines } from './Decor';
import { Reveal } from './Reveal';

export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="py-6 sm:py-8">
      <div className="relative my-0.5 mx-4 overflow-hidden rounded-3xl border border-panel-border bg-panel px-6 py-12 text-center text-panel-foreground sm:mx-6 sm:py-20 lg:mx-auto lg:max-w-4xl">
        <LedgerLines />
        <Reveal className="relative mx-auto max-w-4xl">
          <h2
            id="cta-title"
            className="text-balance text-2xl font-bold tracking-tight text-panel-foreground sm:text-4xl"
          >
            {FINAL.title}
          </h2>
          <p className="mt-5 text-lg text-panel-foreground">{FINAL.body}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to={ROUTES.register}
              className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}
            >
              {HERO.primary}
            </Link>
          </div>
          <p className="mt-4 text-sm text-panel-muted">{FINAL.note}</p>
        </Reveal>
      </div>
    </section>
  );
}
