import { api, ApiResponse } from './core';

export interface UserSettings {
  locale: string;
  timezone: string;
  currency: string;
  theme: string;
  analyticsEnabled: boolean;
  preferences: Record<string, any>;
}

export const settingsApi = {
  get: (): ApiResponse<UserSettings> => api.get('/settings'),
  update: (data: {
    monthlyIncome?: number;
    fixedExpenses?: string[];
    [key: string]: any;
  }): ApiResponse<UserSettings> => api.patch('/settings', data),
};
