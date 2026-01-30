import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@stores/authStore';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { LogOut, User, Settings, CreditCard, Menu } from 'lucide-react';
import ThemeToggleButton from '@/components/theme/ThemeToggleButton';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { authApi } from '@services/api';

interface HeaderProps {
  onMenuClick?: () => void;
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
      <button
        onClick={onMenuClick}
        className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg hover:bg-accent/20 transition-colors focus:outline-none focus:ring-2 focus:ring-primary"
        aria-label="Open navigation menu"
        type="button"
      >
        <Menu className="h-5 w-5 text-foreground" aria-hidden="true" />
      </button>

      {/* Spacer for desktop - keeps right side aligned */}
      <div className="hidden lg:block flex-1" />

      {/* Right side controls */}
      <div className="flex items-center gap-3">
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
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings/appearance');
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent/20 transition-all duration-200 group"
                  type="button"
                >
                  <Settings
                    className="h-4 w-4 transition-transform group-hover:rotate-90"
                    aria-hidden="true"
                  />
                  <span>Settings</span>
                </button>
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    navigate('/settings/subscription');
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent/20 transition-all duration-200 group"
                  type="button"
                >
                  <CreditCard
                    className="h-4 w-4 transition-transform group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <span>Subscription</span>
                </button>
              </div>
              <div className="relative border-t border-border/50 py-2">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    handleLogout();
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-all duration-200 group"
                  type="button"
                >
                  <LogOut
                    className="h-4 w-4 transition-transform group-hover:-translate-x-1"
                    aria-hidden="true"
                  />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
