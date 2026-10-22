import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/design-system';
import { cn } from '@/lib/utils';
import { HERO, ROUTES } from '../content';
import { HeroArt } from './Decor';
import { StatementMock } from './StatementMock';

/** Static dot grid drawn from a border token; no animation. */
function DotGrid() {
  return (
    <svg aria-hidden="true" className="h-full w-full text-border-strong opacity-40">
      <defs>
        <pattern id="hero-dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.5" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hero-dots)" />
    </svg>
  );
}

export function Hero() {
  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      className="relative isolate w-full overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-b from-primary/20 via-brand/10 to-transparent" />
        <div className="absolute inset-0">
          <DotGrid />
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-background to-transparent" />
      </div>
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 text-center sm:pt-14">
        <a
          href="#import"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-medium text-foreground shadow-sm hover:border-border-strong"
        >
          {HERO.pill}
          <ArrowRight aria-hidden="true" className="h-4 w-4 text-primary" />
        </a>
        <h1
          id="hero-title"
          className="mx-auto mt-3 max-w-5xl text-balance text-4xl font-bold tracking-tighter sm:text-6xl lg:text-7xl"
        >
          {HERO.title} <span className="text-primary">{HERO.accent}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-foreground sm:text-lg">{HERO.sub}</p>
        <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link to={ROUTES.register} className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}>
            {HERO.primary}
          </Link>
          <Link
            to={ROUTES.demo}
            className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'rounded-full')}
          >
            {HERO.secondary}
          </Link>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{HERO.note}</p>
        <div className="relative">
          <HeroArt />
          <StatementMock />
        </div>
      </div>
    </section>
  );
}
