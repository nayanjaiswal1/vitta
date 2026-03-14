export const COOKIE_EXPIRY = {
  ACCESS_TOKEN: 7 * 24 * 60 * 60 * 1000, // 7 days
  REFRESH_TOKEN: 30 * 24 * 60 * 60 * 1000, // 30 days
} as const;

export * from './auth.constants';
