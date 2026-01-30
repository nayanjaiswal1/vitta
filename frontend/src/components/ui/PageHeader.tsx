import { ReactNode } from 'react';
import { Search, Filter, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Breadcrumb {
  label: string;
  href?: string;
}

interface PageHeaderButton {
  label: string;
  icon?: any;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  className?: string;
  disabled?: boolean;
}

interface PageHeaderProps {
  // Title and breadcrumbs
  title?: string;
  breadcrumbs?: Breadcrumb[];
  description?: string;

  // Search functionality
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  showSearch?: boolean;

  // Filter functionality
  showFilter?: boolean;
  onFilterClick?: () => void;
  activeFiltersCount?: number;

  // Action buttons
  buttons?: PageHeaderButton[];

  // Custom content (for special cases)
  customLeft?: ReactNode;
  customRight?: ReactNode;

  // Styling
  className?: string;
}

export function PageHeader({
  title,
  breadcrumbs,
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
  const getButtonClasses = (variant: PageHeaderButton['variant'] = 'secondary') => {
    const baseClasses =
      'flex items-center gap-2 rounded-button px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap';

    switch (variant) {
      case 'primary':
        return `${baseClasses} bg-primary text-primary-foreground hover:bg-primary-hover`;
      case 'outline':
        return `${baseClasses} border border-border bg-background text-foreground hover:bg-accent`;
      case 'secondary':
      default:
        return `${baseClasses} border border-border bg-background text-foreground hover:bg-accent`;
    }
  };

  return (
    <div className={`${className}`}>
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav
          className="flex items-center gap-2 text-sm text-muted-foreground mb-2"
          aria-label="Breadcrumb"
        >
          {breadcrumbs.map((crumb, index) => (
            <div key={index} className="flex items-center gap-2">
              {index > 0 && <ChevronRight className="h-4 w-4" />}
              {crumb.href ? (
                <Link to={crumb.href} className="hover:text-foreground transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span
                  className={index === breadcrumbs.length - 1 ? 'text-foreground font-medium' : ''}
                >
                  {crumb.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      )}

      {/* Title */}
      {title && (
        <div className="mb-4">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">{title}</h1>
          {description && <p className="text-muted-foreground mt-1">{description}</p>}
        </div>
      )}

      {/* Search and Actions Row */}
      <div className="flex flex-col gap-3 sm:gap-0 sm:flex-row sm:items-center sm:justify-between">
        {/* Left side: Search or custom content */}
        <div className="flex-1 min-w-0">
          {customLeft ? (
            customLeft
          ) : showSearch ? (
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue}
                onChange={(e) => onSearchChange?.(e.target.value)}
                className="w-full rounded-input border border-border bg-background text-foreground py-2 pl-9 sm:pl-10 pr-3 sm:pr-4 text-sm sm:text-base focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground"
              />
            </div>
          ) : (
            <div /> // Empty placeholder to maintain layout
          )}
        </div>

        {/* Right side: Filter + Buttons or custom content */}
        <div className="flex flex-wrap items-center gap-2">
          {customRight ? (
            customRight
          ) : (
            <>
              {/* Filter button */}
              {showFilter && (
                <button
                  onClick={onFilterClick}
                  className="flex items-center gap-1.5 sm:gap-2 rounded-button border border-border bg-background px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-foreground hover:bg-accent whitespace-nowrap"
                >
                  <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span className="hidden xs:inline">Filters</span>
                  {activeFiltersCount > 0 && (
                    <span className="rounded-full bg-primary text-primary-foreground px-1.5 sm:px-2 py-0.5 text-xs">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
              )}

              {/* Action buttons */}
              {buttons.map((button, index) => {
                const Icon = button.icon;
                return (
                  <button
                    key={index}
                    onClick={button.onClick}
                    disabled={button.disabled}
                    className={`${getButtonClasses(button.variant)} ${button.className || ''} ${
                      button.disabled ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                    {button.label}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
