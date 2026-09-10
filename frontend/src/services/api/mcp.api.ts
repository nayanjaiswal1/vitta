import { api, ApiResponse } from './core';
import { API_CONFIG } from '@config/api.config';

// /oauth/* lives outside the /api prefix (it must match the bare paths an MCP client is
// told to use), so build an absolute URL off the API origin instead of a relative path.
const oauthOrigin = API_CONFIG.baseURL.replace(/\/api\/?$/, '');

export const mcpOAuthApi = {
  consent: (data: {
    client_id: string;
    redirect_uri: string;
    code_challenge: string;
    scope?: string;
    state?: string;
  }): ApiResponse<{ redirectTo: string }> => api.post(`${oauthOrigin}/oauth/consent`, data),
};
