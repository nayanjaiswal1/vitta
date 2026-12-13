import { defineConfig, searchForWorkspaceRoot } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { VitePWA } from 'vite-plugin-pwa';
import compression from 'vite-plugin-compression';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    // PWA plugin for service worker and offline support
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'robots.txt', 'apple-touch-icon.png'],
      manifest: {
        name: 'Finance Management System',
        short_name: 'FMS',
        description: 'AI-powered Finance Management System',
        theme_color: '#185951',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Workbox options for service worker
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // Bank/merchant logos are cached when first shown instead of all being downloaded up front.
        globIgnores: ['**/logos/**'],
        runtimeCaching: [
          {
            urlPattern: /\/logos\/(banks|merchants)\/.*\.svg$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'brand-logos-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          // No /api caching: responses are per-user and session-bound (a cached /auth/me said
          // "signed in" after the session ended). React Query's persisted cache covers startup.
        ],
      },
    }),
    // Gzip compression
    compression({
      algorithm: 'gzip',
      ext: '.gz',
    }),
    // Brotli compression
    compression({
      algorithm: 'brotliCompress',
      ext: '.br',
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@shared': path.resolve(__dirname, '../shared'),
      '@components': path.resolve(__dirname, './src/components'),
      '@config': path.resolve(__dirname, './src/config'),
      '@features': path.resolve(__dirname, './src/features'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@services': path.resolve(__dirname, './src/services'),
      '@stores': path.resolve(__dirname, './src/stores'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@types': path.resolve(__dirname, './src/types'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@lib': path.resolve(__dirname, './src/lib'),
      // Force single React instance - critical for hooks to work
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
    dedupe: ['react', 'react-dom'],
  },
  server: {
    host: true,
    port: 5173,
    // `@shared` (the repo's shared/ folder) sits outside the frontend root.
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), path.resolve(__dirname, '../shared')] },
    proxy: {
      '/api': {
        // ponytail: VITE_PROXY_TARGET lets a dev point locally at the deployed backend
        // (e.g. Render) without touching its CORS allowlist. Proxying server-side
        // sidesteps browser CORS entirely, but the target's auth cookies are still set
        // as Secure + SameSite=None (required for its own cross-site prod setup), which
        // browsers silently drop on a plain http://localhost response — so strip that
        // when proxying, local dev talks over http.
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyRes', (proxyRes) => {
            const setCookie = proxyRes.headers['set-cookie'];
            if (setCookie) {
              proxyRes.headers['set-cookie'] = setCookie.map((cookie) =>
                cookie.replace(/;\s*Secure/gi, '').replace(/SameSite=None/gi, 'SameSite=Lax'),
              );
            }
          });
        },
      },
      // MCP OAuth consent calls and the agent setup doc live at bare backend paths, not /api.
      '/oauth': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
      },
      '/agent-setup.md': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // Disable sourcemaps in production for smaller bundle
    minify: 'terser',
    terserOptions: {
      compress: {
        pure_funcs: ['console.log', 'console.debug', 'console.info'], // Strip noisy logs, keep console.error/warn for prod debugging
        drop_debugger: true,
      },
    },
    rollupOptions: {
      output: {
        // Optimized code splitting
        manualChunks: {
          // Core vendor chunk
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],

          // UI libraries
          'vendor-ui': [
            '@radix-ui/react-dialog',
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-select',
            '@radix-ui/react-tabs',
            '@radix-ui/react-toast',
          ],

          // Data fetching
          'vendor-query': ['@tanstack/react-query', '@tanstack/react-query-devtools'],

          // Charts (large library)
          'vendor-charts': ['recharts'],

          // Forms
          'vendor-forms': ['react-hook-form', '@hookform/resolvers', 'zod'],

          // Utilities
          'vendor-utils': ['axios', 'date-fns', 'clsx', 'tailwind-merge'],

          // Internationalization
          'vendor-i18n': ['i18next', 'react-i18next', 'i18next-browser-languagedetector'],
        },
        // Optimize chunk names
        chunkFileNames: (chunkInfo) => {
          const facadeModuleId = chunkInfo.facadeModuleId
            ? chunkInfo.facadeModuleId.split('/').slice(-2).join('/')
            : 'chunk';
          return `assets/[name]-[hash].js`;
        },
      },
    },
    // Chunk size warnings
    chunkSizeWarningLimit: 1000, // 1MB
    // Asset optimization
    assetsInlineLimit: 4096, // 4KB - inline smaller assets
  },
  // Dependency optimization
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query', 'recharts'],
    exclude: ['@tanstack/react-query-devtools'],
  },
  // Performance optimizations
  esbuild: {
    logOverride: { 'this-is-undefined-in-esm': 'silent' },
    treeShaking: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
    // each jsdom worker holds ~0.5-1GB; uncapped it is one per core
    poolOptions: { threads: { maxThreads: 4, minThreads: 1 } },
  },
});
