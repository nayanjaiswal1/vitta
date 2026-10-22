import { Link } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import Logo from '@/components/layout/Logo';
import { BRAND, FOOTER } from '../content';

const LINK =
  'inline-flex min-h-[44px] items-center text-sm text-muted-foreground hover:text-foreground sm:min-h-0 sm:py-1.5';

export function LandingFooter() {
  return (
    <footer className="mt-10 border-t border-border bg-card">
      <div className="mx-auto max-w-4xl px-4 pt-10">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <a
              href="#top"
              aria-label={`${BRAND}, back to top`}
              className="inline-flex min-h-[44px] items-center"
            >
              <Logo className="h-6 w-6" />
            </a>
            <p className="mt-2 max-w-xs text-sm text-muted-foreground">{FOOTER.blurb}</p>
          </div>
          {FOOTER.columns.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h2 className="text-sm font-semibold text-foreground">{col.heading}</h2>
              <ul className="mt-2">
                {col.links.map((l) => (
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
          ))}
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-border py-4">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} {BRAND}
          </p>
          <a
            href="#top"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
            Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
