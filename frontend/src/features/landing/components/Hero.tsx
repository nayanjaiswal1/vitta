import { Link } from 'react-router-dom';
import { buttonVariants } from '@/design-system';
import { HERO, ROUTES } from '../content';
import { HeroArt } from './Decor';
import { StatementMock } from './StatementMock';

export function Hero() {
  return (
    <section id="top" aria-labelledby="hero-title" className="w-full overflow-hidden">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-12 text-center sm:pt-20">
        <h1
          id="hero-title"
          className="mx-auto max-w-5xl text-balance text-4xl font-bold tracking-tighter sm:text-6xl lg:text-7xl"
        >
          {HERO.title} <span className="text-primary">{HERO.accent}</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-foreground sm:text-lg">{HERO.sub}</p>
        <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link to={ROUTES.register} className={buttonVariants({ size: 'lg' })}>
            {HERO.primary}
          </Link>
          <Link to={ROUTES.demo} className={buttonVariants({ size: 'lg', variant: 'outline' })}>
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
