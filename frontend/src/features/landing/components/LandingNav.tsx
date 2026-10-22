import { Link } from 'react-router-dom';
import { buttonVariants } from '@/design-system';
import { cn } from '@/lib/utils';
import Logo from '@/components/layout/Logo';
import { BRAND, HERO, NAV_LINKS, ROUTES } from '../content';

const LINK =
  'inline-flex min-h-[44px] items-center rounded-button px-3 text-sm text-muted-foreground transition-colors hover:text-foreground';

export function LandingNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/60 bg-background/70 backdrop-blur-xl backdrop-saturate-150">
      <nav
        aria-label="Main"
        className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-4"
      >
        <a href="#top" aria-label={BRAND} className="inline-flex min-h-[44px] items-center">
          <Logo className="h-5 w-5" />
        </a>
        <ul className="hidden items-center md:flex">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className={LINK}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1">
          <Link to={ROUTES.login} className={cn(LINK, 'hidden xs:inline-flex')}>
            Sign in
          </Link>
          <Link to={ROUTES.register} className={cn(buttonVariants({ size: 'lg' }), 'rounded-full')}>
            {HERO.primary}
          </Link>
        </div>
      </nav>
    </header>
  );
}
