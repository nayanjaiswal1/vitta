import { ReactNode } from 'react';
import { Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PageHeaderButton {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
  disabled?: boolean;
}

/**
 * Search + actions row for a page.
 *
 * It used to also accept `title` and `breadcrumbs`, typed and documented, and
 * then discard both — the breadcrumb trail is rendered by the app header from
 * the route, so nine pages were passing data nowhere. Those props are gone.
 */
interface PageHeaderProps {
  description?: string;

  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  showSearch?: boolean;

  showFilter?: boolean;
  onFilterClick?: () => void;
  activeFiltersCount?: number;

  buttons?: PageHeaderButton[];

  customLeft?: ReactNode;
  customRight?: ReactNode;

  className?: string;
}

export function PageHeader({
  description,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  showSearch = false,
  showFilter = false,
  onFilterClick,
  activeFiltersCount = 0,
  buttons = [],
  customLeft,
  customRight,
  className = '',
}: PageHeaderProps) {
  return (
    <div className={className}>
      {description && <p className="mb-4 text-sm text-muted-foreground">{description}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-0">
        <div className="min-w-0 flex-1">
          {customLeft ??
            (showSearch ? (
              <div className="relative max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label={searchPlaceholder}
                  placeholder={searchPlaceholder}
                  value={searchValue}
                  onChange={(e) => onSearchChange?.(e.target.value)}
                  className="pl-9"
                />
              </div>
            ) : null)}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {customRight ?? (
            <>
              {showFilter && (
                <Button onClick={onFilterClick} variant="outline" size="sm">
                  <Filter className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden xs:inline">Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="rounded-full bg-primary px-1.5 py-0.5 text-xs text-primary-foreground">
                      {activeFiltersCount}
                    </span>
                  )}
                </Button>
              )}

              {buttons.map((button) => {
                const Icon = button.icon;
                return (
                  <Button
                    key={button.label}
                    onClick={button.onClick}
                    disabled={button.disabled}
                    variant={button.variant === 'primary' ? 'default' : 'outline'}
                    size="sm"
                    className={button.className}
                  >
                    {Icon && <Icon className="h-4 w-4" />}
                    {button.label}
                  </Button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
