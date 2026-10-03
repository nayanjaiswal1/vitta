import { api, ApiResponse } from './core';

export interface UserSettings {
  locale: string;
  timezone: string;
  /** null until chosen (detected on first load). */
  currency: string | null;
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
