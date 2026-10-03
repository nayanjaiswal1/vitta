import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import Sidebar from './Sidebar';
import Header from './Header';
import MobileNav from './MobileNav';
import DemoBanner from './DemoBanner';
import { SkipNav } from '@/components/a11y';
import { useWebSocket } from '@/hooks/useWebSocket';
import { API_CONFIG } from '@/config/api.config';
import AiSyncChat from '@features/statement-sync/components/AiSyncChat';
import { BreadcrumbProvider } from '@/context/BreadcrumbContext';
import { useUserSettings, useUpdateUserSettings } from '@/hooks/useUserSettings';
import { detectCurrency } from '@/utils/detectCurrency';
import { usePreferencesStore } from '@/stores/preferencesStore';

export default function Layout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const queryClient = useQueryClient();

  // The saved currency (also used by the server for insight/AI text) is the one the app shows.
  // A new user has none yet: detect it from the browser once and save it (changeable in Settings).
  // Only a fresh fetch counts: the saved query cache can lag behind a change made just before a reload.
  const { data: fetched, isFetchedAfterMount } = useUserSettings({ refetchOnMount: 'always' });
  const settings = isFetchedAfterMount ? fetched : undefined;
  const updateSettings = useUpdateUserSettings();
  const setCurrency = usePreferencesStore((s) => s.setCurrency);
  useEffect(() => {
    if (!settings) return;
    if (settings.currency) {
      if (settings.currency !== usePreferencesStore.getState().preferences.currency)
        setCurrency(settings.currency);
    } else if (updateSettings.isIdle) updateSettings.mutate({ currency: detectCurrency() });
  }, [settings, setCurrency, updateSettings]);

  // Initialize WebSocket connection only if enabled
  const { on } = useWebSocket({
    namespace: '/notifications',
    autoConnect: API_CONFIG.websocket.enabled,
    onConnect: () => {},
    onDisconnect: () => {},
    onError: (error) => {
      console.error('❌ WebSocket connection error:', error);
    },
  });

  // Listen for notification events (only if WebSocket is enabled)
  useEffect(() => {
    if (!API_CONFIG.websocket.enabled) {
      return;
    }

    on('notification', () => {
      // Invalidate notifications cache to refetch
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    on('unreadCount', (data) => {
      // Update unread count query
      queryClient.setQueryData(['notifications-unread-count'], data);
    });
  }, [on, queryClient]);

  const handleOpenMobileNav = () => {
    setIsMobileNavOpen(true);
  };

  const handleCloseMobileNav = () => {
    setIsMobileNavOpen(false);
  };

  return (
    <BreadcrumbProvider>
      <div className="flex h-screen bg-background transition-colors">
        {/* Skip Navigation for accessibility */}
        <SkipNav />

        {/* Desktop Sidebar - Hidden on mobile */}
        <aside className="hidden h-screen shrink-0 lg:flex" aria-label="Main navigation">
          <Sidebar />
        </aside>

        {/* Mobile Navigation Drawer */}
        <MobileNav isOpen={isMobileNavOpen} onClose={handleCloseMobileNav} />

        <div className="flex flex-1 flex-col overflow-hidden">
          <DemoBanner />
          <Header onMenuClick={handleOpenMobileNav} />
          <main
            id="main-content"
            className="flex-1 overflow-y-auto [scrollbar-gutter:stable] bg-background p-4 sm:p-6 lg:p-8"
            role="main"
            tabIndex={-1}
          >
            <Outlet />
          </main>
        </div>

        {/* AI sync and edit - Floating chat */}
        <AiSyncChat />

        {/* Quick Add Floating Action Button */}
      </div>
    </BreadcrumbProvider>
  );
}
