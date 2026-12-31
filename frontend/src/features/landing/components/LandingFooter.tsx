import { Link } from 'react-router-dom';
import Logo from '@/components/layout/Logo';
import { BRAND, FOOTER } from '../content';

const LINK =
  'inline-flex min-h-[44px] items-center text-sm text-muted-foreground hover:text-foreground';

export function LandingFooter() {
  return (
    <footer className="mt-10 border-t border-border">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <a
            href="#top"
            aria-label={`${BRAND}, back to top`}
            className="inline-flex min-h-[44px] items-center"
          >
            <Logo className="h-6 w-6" />
          </a>
          <p className="text-sm text-muted-foreground">{FOOTER.blurb}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} {BRAND}
          </p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            {FOOTER.links.map((l) => (
              <li key={l.label}>
                {l.href.startsWith('#') ? (
                  <a href={l.href} className={LINK}>
                    {l.label}
                  </a>
                ) : (
                  <Link to={l.href} className={LINK}>
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
