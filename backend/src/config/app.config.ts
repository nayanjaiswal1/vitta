import { registerAs } from '@nestjs/config';

export const appConfig = registerAs('app', () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  apiPrefix: process.env.API_PREFIX || 'api',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  // Public origin of this API, e.g. https://vitta.example.com. The MCP OAuth issuer and every
  // URL it advertises come from here; unset (local dev) falls back to the request's origin.
  backendUrl: (process.env.BACKEND_URL || '').replace(/\/+$/, ''),
  // Comma-separated list, e.g. "https://app.example.com,http://localhost:5173"
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
}));
