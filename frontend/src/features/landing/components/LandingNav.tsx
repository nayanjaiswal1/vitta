import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { buttonVariants } from '@/design-system';
import { cn } from '@/lib/utils';
import Logo from '@/components/layout/Logo';
import { BRAND, HERO, NAV_LINKS, ROUTES } from '../content';

const LINK =
  'inline-flex min-h-[44px] items-center rounded-button px-3 text-sm text-muted-foreground transition-colors hover:text-foreground';

export function LandingNav() {
  const menuRef = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => menuRef.current?.removeAttribute('open');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const menu = menuRef.current;
      if (e.key !== 'Escape' || !menu?.open) return;
      menu.open = false;
      menu.querySelector('summary')?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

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
          <Link to={ROUTES.login} className={LINK}>
            Sign in
          </Link>
          <Link to={ROUTES.register} className={cn(buttonVariants(), 'min-h-[44px]')}>
            {HERO.primary}
          </Link>
          <details ref={menuRef} className="group relative md:hidden">
            <summary
              aria-label="Page sections"
              className="flex h-11 w-11 list-none items-center justify-center rounded-button text-foreground hover:bg-muted [&::-webkit-details-marker]:hidden"
            >
              <Menu aria-hidden="true" className="h-5 w-5" />
            </summary>
            <ul className="absolute right-0 top-full mt-1 w-44 rounded-card border border-border bg-popover p-1 shadow-dropdown">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} onClick={closeMenu} className={cn(LINK, 'w-full')}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
