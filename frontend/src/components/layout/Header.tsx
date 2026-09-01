import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, User, Settings, CreditCard, Menu, ChevronRight } from 'lucide-react';
import ThemeToggleButton from '@/components/theme/ThemeToggleButton';
import PaletteSwitcher from '@/components/theme/PaletteSwitcher';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { authApi } from '@services/api';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { Button } from '@/components/ui/button';

interface HeaderProps {
  onMenuClick?: () => void;
}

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
      crumbs.push({ label: contextLabel.label, path: pathSoFar });
    } else if (!isUUID(segment)) {
      crumbs.push({
        label: segment
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' '),
        path: pathSoFar,
      });
    }
  }

  if (crumbs.length === 0) return null;

  return (
    <nav
      className="hidden lg:flex items-center gap-1.5 text-sm flex-1 min-w-0"
      aria-label="Breadcrumb"
    >
      {crumbs.map((crumb, idx) => (
        <span key={crumb.path} className="flex items-center gap-1.5 min-w-0">
          {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />}
          {idx === crumbs.length - 1 ? (
            <span className="font-semibold text-foreground truncate">{crumb.label}</span>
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
    <div
      className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 z-40 bg-background/80 backdrop-blur-sm border-b border-border/50"
      role="toolbar"
      aria-label="User actions"
    >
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
        <PaletteSwitcher />
        <ThemeToggleButton />

        {/* Notification bell */}
        <NotificationBell />

        {/* Profile dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="group relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary shadow-lg transition-all duration-200 hover:shadow-glow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
            aria-label={`${user?.firstName} ${user?.lastName} - Profile menu`}
            aria-expanded={isProfileOpen}
            type="button"
          >
            <User
              className="h-5 w-5 text-primary-foreground transition-transform group-hover:scale-110"
              aria-hidden="true"
            />
          </button>

          {/* Dropdown menu */}
          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg border border-border/50 bg-card/95 backdrop-blur-md shadow-xl animate-scale-in overflow-hidden">
              {/* Subtle gradient border effect */}
              <div className="absolute inset-0 rounded-lg bg-gradient-to-br from-primary/20 via-transparent to-accent/20 opacity-50 pointer-events-none" />

              <div className="relative px-4 py-3 border-b border-border/50">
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
                <Button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings/subscription');
                  }}
                  variant="ghost"
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-foreground justify-start h-auto group"
                  type="button"
                >
                  <CreditCard
                    className="h-4 w-4 transition-transform group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span>Subscription</span>
                </Button>
              </div>
              <div className="relative border-t border-border/50 py-2">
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
    </div>
  );
}
