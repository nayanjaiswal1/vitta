import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, User, Settings, Menu, ChevronRight } from 'lucide-react';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { authApi } from '@services/api';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Button } from '@/design-system';
import { cn } from '@/lib/utils';

interface HeaderProps {
  onMenuClick?: () => void;
}

const ACRONYMS = new Set(['ai', 'api', 'mcp']);

function Breadcrumb() {
  const location = useLocation();
  const { labels } = useBreadcrumbContext();

  const isUUID = (s: string) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);

  const segments = location.pathname.split('/').filter(Boolean);

  const crumbs: { label: string; path: string }[] = [];
  let pathSoFar = '';

  for (const segment of segments) {
    pathSoFar += `/${segment}`;
    // Check if there's a context-provided label for this path (e.g. account name for UUID segments)
    const contextLabel = labels.find((l) => l.path === pathSoFar);
    if (contextLabel) {
      // Empty label is a signal to hide this segment entirely (e.g. merge it into the next crumb)
      if (contextLabel.label) {
        crumbs.push({ label: contextLabel.label, path: pathSoFar });
      }
    } else if (!isUUID(segment)) {
      crumbs.push({
        label: segment
          .split('-')
          .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
          .join(' '),
        path: pathSoFar,
      });
    }
  }

  // Detail pages (/accounts/<id>) print the record's name as their own h1.
  const pageHasOwnHeading = segments.length === 0 || isUUID(segments[segments.length - 1]);
  const pageName = crumbs[crumbs.length - 1]?.label ?? 'Dashboard';
  const Current = pageHasOwnHeading ? 'span' : 'h1';
  useDocumentTitle(`${pageName} | Vitta`);

  if (crumbs.length === 0) return <div className="flex-1" />;

  return (
    <nav className="flex items-center gap-1.5 text-sm flex-1 min-w-0" aria-label="Breadcrumb">
      {crumbs.map((crumb, idx) => (
        <span
          key={crumb.path}
          className={cn(
            'items-center gap-1.5 min-w-0',
            idx === crumbs.length - 1 ? 'flex' : 'hidden lg:flex',
          )}
        >
          {idx > 0 && (
            <ChevronRight
              className="hidden h-3.5 w-3.5 flex-shrink-0 text-muted-foreground lg:block"
              aria-hidden="true"
            />
          )}
          {idx === crumbs.length - 1 ? (
            <Current
              className="truncate text-base font-semibold text-foreground sm:text-base"
              aria-current="page"
            >
              {crumb.label}
            </Current>
          ) : (
            <Link
              to={crumb.path}
              className="text-muted-foreground hover:text-foreground transition-colors truncate"
            >
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleLogout = async () => {
    try {
      // Call backend logout endpoint to clear cookies
      await authApi.logout();
      console.log('Logout API call successful');
    } catch (error) {
      console.error('Logout error:', error);
      // Continue with logout even if API call fails
    } finally {
      // Clear React Query cache to prevent flickering
      queryClient.clear();
      localStorage.removeItem('fms-query-cache');

      // Clear local auth state
      logout();
      console.log('Local auth state and cache cleared');

      // Use window.location for hard navigation to ensure clean state
      window.location.href = '/login';
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="z-40 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-background/85 px-4 backdrop-blur sm:px-6">
      {/* Mobile menu button */}
      <Button
        onClick={onMenuClick}
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation menu"
        type="button"
      >
        <Menu className="h-5 w-5 text-foreground" aria-hidden="true" />
      </Button>

      {/* Breadcrumb for desktop - replaces the plain spacer */}
      <Breadcrumb />

      {/* Right side controls */}
      <div className="flex items-center gap-3">
        {/* Notification bell */}
        <NotificationBell />

        {/* Profile dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex h-11 w-11 items-center justify-center rounded-full sm:h-9 sm:w-9 bg-primary shadow-button transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            aria-label={`${user?.firstName} ${user?.lastName} - Profile menu`}
            aria-expanded={isProfileOpen}
            type="button"
          >
            <User className="h-4 w-4 text-primary-foreground" aria-hidden="true" />
          </button>

          {/* Dropdown menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-card border border-border bg-popover shadow-dropdown animate-scale-in">
              <div className="relative px-4 py-3 border-b border-border">
                <p className="font-medium text-foreground">
                  {user?.firstName} {user?.lastName}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{user?.email}</p>
              </div>
              <div className="relative py-2">
                <Button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings/appearance');
                  }}
                  variant="ghost"
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-foreground justify-start h-auto group"
                  type="button"
                >
                  <Settings
                    className="h-4 w-4 transition-transform group-hover:rotate-90"
                    aria-hidden="true"
                  />
                  <span>Settings</span>
                </Button>
              </div>
              <div className="relative border-t border-border py-2">
                <Button
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleLogout();
                  }}
                  variant="ghost"
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 justify-start h-auto group"
                  type="button"
                >
                  <LogOut
                    className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                  <span>Logout</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
