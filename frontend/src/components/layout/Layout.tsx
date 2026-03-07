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
import { AIChatbot } from '@/components/ai-chatbot';
import { BreadcrumbProvider } from '@/context/BreadcrumbContext';

export default function Layout() {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const queryClient = useQueryClient();

  // Initialize WebSocket connection only if enabled
  const { on } = useWebSocket({
    namespace: '/notifications',
    autoConnect: API_CONFIG.websocket.enabled,
    onConnect: () => {
      console.log('✅ Connected to real-time notifications');
    },
    onDisconnect: () => {
      console.log('⚠️ Disconnected from real-time notifications. Retrying...');
    },
    onError: (error) => {
      console.error('❌ WebSocket connection error:', error);
    },
  });

  // Listen for notification events (only if WebSocket is enabled)
  useEffect(() => {
    if (!API_CONFIG.websocket.enabled) {
      return;
    }

    on('notification', (notification) => {
      console.log('🔔 Received notification:', notification);
      // Invalidate notifications cache to refetch
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    on('unreadCount', (data) => {
      console.log('📬 Updated unread count:', data.count);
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
        <aside className="hidden lg:flex h-screen" aria-label="Main navigation">
          <Sidebar />
        </aside>

        {/* Mobile Navigation Drawer */}
        <MobileNav isOpen={isMobileNavOpen} onClose={handleCloseMobileNav} />

        <div className="flex flex-1 flex-col overflow-hidden">
          <DemoBanner />
          <Header onMenuClick={handleOpenMobileNav} />
          <main
            id="main-content"
            className="flex-1 overflow-y-auto bg-background p-4 sm:p-6 lg:p-8"
            role="main"
            tabIndex={-1}
          >
            <Outlet />
          </main>
        </div>

        {/* AI Chatbot - Floating Widget */}
        <AIChatbot />

        {/* Quick Add Floating Action Button */}
      </div>
    </BreadcrumbProvider>
  );
}
