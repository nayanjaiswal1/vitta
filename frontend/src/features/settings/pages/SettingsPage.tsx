import { Suspense } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { LoadingSpinner } from '@/design-system';
import { ErrorBoundary } from '@/components/error-boundary';
import { cn } from '@/lib/utils';
import { SETTINGS_NAV } from '../config/settings.config';

export default function SettingsPage() {
  const { pathname } = useLocation();
  const current = SETTINGS_NAV.flatMap((g) => g.items).find((i) =>
    pathname.startsWith(`/settings/${i.id}`),
  );

  return (
    <div className="grid gap-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-8">
      {/* Mobile: one scrollable row. Desktop: grouped sidebar. */}
      <nav aria-label="Settings" className="md:sticky md:top-0 md:self-start">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1 scrollbar-hide md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:px-0">
          {SETTINGS_NAV.map((group) => (
            <div key={group.label} className="flex gap-1 md:flex-col md:gap-0.5">
              <p className="hidden px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:block">
                {group.label}
              </p>
              {group.items.map(({ id, label, icon: Icon }) => (
                <NavLink
                  key={id}
                  to={id}
                  className={({ isActive }) =>
                    cn(
                      'flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isActive
                        ? 'bg-accent font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </div>
      </nav>

      <div className="min-w-0 max-w-4xl space-y-4">
        {current && (
          <header>
            <h1 className="text-lg font-semibold text-foreground">{current.label}</h1>
            <p className="text-sm text-muted-foreground">{current.description}</p>
          </header>
        )}
        <ErrorBoundary level="component">
          {/* Tabs are lazy: suspend here so the nav and header stay put while one loads. */}
          <Suspense fallback={<LoadingSpinner />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}
