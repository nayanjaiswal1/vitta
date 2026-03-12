import { registerAs } from '@nestjs/config';

const getSecret = (key: string, fallback: string, isRequired = false): string => {
  const value = process.env[key] || fallback;
  if (isRequired && !process.env[key]) {
    throw new Error(`${key} environment variable is required in production`);
  }
  return value;
};

const isProduction = process.env.NODE_ENV === 'production';

export const jwtConfig = registerAs('jwt', () => ({
  secret:
    isProduction && !process.env.JWT_SECRET
      ? (() => {
          throw new Error('JWT_SECRET is required in production');
        })()
      : getSecret('JWT_SECRET', 'dev-secret-key-not-for-production', isProduction),
  expiresIn: process.env.JWT_EXPIRATION || '7d',
  refreshSecret:
    isProduction && !process.env.JWT_REFRESH_SECRET
      ? (() => {
          throw new Error('JWT_REFRESH_SECRET is required in production');
        })()
      : getSecret('JWT_REFRESH_SECRET', 'dev-refresh-secret-not-for-production', isProduction),
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRATION || '30d',
}));
