import Constants from 'expo-constants';

export const GOOGLE_CONFIG = {
  clientId: Constants.expoConfig?.extra?.googleClientId || '',
  redirectUri: Constants.expoConfig?.extra?.googleRedirectUri || 'fms://auth/callback/google',
  scopes: ['openid', 'profile', 'email'],
  authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
};

export const API_CONFIG = {
  baseUrl:
    (Constants.expoConfig?.extra?.apiUrl as string) ||
    (Constants.manifest as any)?.extra?.apiUrl ||
    'http://10.0.2.2:3000/api',
};
