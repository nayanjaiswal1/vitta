// Cookie expiration times (in milliseconds)
export const COOKIE_EXPIRY = {
  ACCESS_TOKEN: 7 * 24 * 60 * 60 * 1000, // 7 days
  REFRESH_TOKEN: 30 * 24 * 60 * 60 * 1000, // 30 days
} as const;

// Rate limiting defaults
export const RATE_LIMITS = {
  LOGIN: { ttl: 900000, limit: 3 }, // 3 attempts per 15 minutes
  REGISTER: { ttl: 3600000, limit: 3 }, // 3 attempts per hour
  DEMO_LOGIN: { ttl: 60000, limit: 5 }, // 5 per minute
  PASSWORD_RESET: { ttl: 3600000, limit: 3 }, // 3 per hour
  EMAIL_VERIFY: { ttl: 3600000, limit: 5 }, // 5 per hour
} as const;

// Token expiry times
export const TOKEN_EXPIRY = {
  EMAIL_VERIFICATION: 24 * 60 * 60 * 1000, // 24 hours
  PASSWORD_RESET: 3600000, // 1 hour
  OAUTH_STATE: 10 * 60 * 1000, // 10 minutes
} as const;

// Demo user settings
export const DEMO_SETTINGS = {
  MAX_AGE_HOURS: 24,
  INACTIVITY_TIMEOUT_HOURS: 2,
} as const;
