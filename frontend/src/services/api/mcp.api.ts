import { api, ApiResponse } from './core';
import { API_CONFIG } from '@config/api.config';

// /oauth/* lives outside the /api prefix (it must match the bare paths an MCP client is
// told to use), so build an absolute URL off the API origin instead of a relative path.
// A relative baseURL ("/api", same-origin deploys) leaves an empty origin, and axios would then
// join "/oauth/..." onto "/api": always pass an absolute URL.
const oauthOrigin = API_CONFIG.baseURL.replace(/\/api\/?$/, '');

/** Origin that serves /mcp and /agent-setup.md for this deployment. */
export function backendPublicOrigin(): string {
  return oauthOrigin || window.location.origin;
}

export interface ConsentRequest {
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  scope?: string;
  state?: string;
  granted_scopes?: string[];
  confirm_new_scopes?: boolean;
}

export interface ConsentDetails {
  clientName: string;
  redirectHost: string;
  scopes: string[];
  newScopes: string[];
  reapproval: boolean;
}

export const mcpOAuthApi = {
  consentDetails: (params: {
    client_id: string;
    redirect_uri: string;
    scope?: string;
  }): ApiResponse<ConsentDetails> =>
    api.get(`${backendPublicOrigin()}/oauth/consent/details`, { params }),
  consent: (data: ConsentRequest): ApiResponse<{ redirectTo: string }> =>
    api.post(`${backendPublicOrigin()}/oauth/consent`, data),
  deny: (data: Omit<ConsentRequest, 'code_challenge'>): ApiResponse<{ redirectTo: string }> =>
    api.post(`${backendPublicOrigin()}/oauth/consent/deny`, data),
};
