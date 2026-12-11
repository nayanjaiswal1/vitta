import { LoadingSpinner } from '@/design-system';
import React, { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ErrorBoundary } from '@/components/error-boundary';
import { queryClient } from '@config/queryClient';
import { Toaster } from 'react-hot-toast';
import App from './App';
import './styles/index.css';
import './i18n/config';

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <LoadingSpinner size="lg" />
      <p className="mt-4 text-muted-foreground">Loading...</p>
    </div>
  </div>
);

// The service worker (/sw.js) is registered by vite-plugin-pwa (registerType: autoUpdate).
// ponytail: older builds cached /api responses here; drop once every client has loaded this build.
window.caches?.delete('api-cache');

console.log('[FMS] main.tsx executing - calling createRoot');
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary level="app">
      <Suspense fallback={<LoadingFallback />}>
        <HelmetProvider>
          <ThemeProvider>
            <QueryClientProvider client={queryClient}>
              <BrowserRouter>
                <App />
              </BrowserRouter>
              <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
          </ThemeProvider>
        </HelmetProvider>
      </Suspense>
      <Toaster
        toastOptions={{
          style: {
            background: 'hsl(var(--card))',
            color: 'hsl(var(--card-foreground))',
            border: '1px solid hsl(var(--border))',
          },
        }}
      />
    </ErrorBoundary>
  </React.StrictMode>,
);
