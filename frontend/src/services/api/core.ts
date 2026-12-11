import axios, { AxiosError } from 'axios';
import { useAuthStore } from '@stores/authStore';
import { API_CONFIG } from '@config/api.config';
import { queryClient } from '@config/queryClient';

// Module augmentation to allow _retry flag on Axios request config
declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean;
  }
}

// Timeout error code for explicit handling
const TIMEOUT_ERROR_CODE = 'ECONNABORTED';

// Since the response interceptor unwraps response.data, our API methods return the unwrapped data directly
type ApiResponse<T = any> = Promise<T>;

export const api = axios.create({
  baseURL: API_CONFIG.baseURL,
  // Explicit timeout - requests will abort after this duration
  timeout: API_CONFIG.timeout,
  headers: {
    'Content-Type': 'application/json',
  },
});

// The session is really over (refresh said 401/403): drop the user's cached data and auth state.
// App's routes then redirect to /login in place, with no full page reload (that reload was the
// flicker). A 429/5xx/network failure is not a logout: the request just fails.
const endSession = () => {
  const authStore = useAuthStore.getState();
  if (!authStore.isAuthenticated) return;
  queryClient.clear();
  localStorage.removeItem('fms-query-cache');
  authStore.logout();
  // BrowserRouter follows popstate, so this is a client-side redirect, not a reload.
  window.history.replaceState(null, '', '/login');
  window.dispatchEvent(new PopStateEvent('popstate'));
};
const isSessionOver = (err: unknown) =>
  [401, 403].includes((err as AxiosError)?.response?.status ?? 0);

// Track if a refresh is in progress to prevent multiple simultaneous refresh attempts
let isRefreshing = false;
let failedQueue: Array<{ resolve: (value?: any) => void; reject: (reason?: any) => void }> = [];

const processQueue = (error: any = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve();
    }
  });
  failedQueue = [];
};

// On a fresh load the stored session may have an expired access cookie. Without a gate every
// query fires at once, all 401, wait for one refresh and run again (2x the requests). So requests
// outside /auth/ wait for the first auth call (App's /auth/me, which refreshes once if needed).
const isAuthUrl = (url?: string) => !!url && /\/auth\/(me|login|register|refresh)/.test(url);
let releaseGate: () => void = () => {};
const sessionGate = new Promise<void>((resolve) => {
  releaseGate = resolve;
  // Never block the app for long if no auth call ever happens (e.g. a public page).
  setTimeout(resolve, 5000);
});

// Request interceptor - cookies are sent automatically
api.interceptors.request.use(
  async (config) => {
    if (!isAuthUrl(config.url)) await sessionGate;
    // Ensure credentials are included for cookie-based auth
    config.withCredentials = true;
    // Explicitly set timeout on each request (defense in depth)
    config.timeout = API_CONFIG.timeout;
    return config;
  },
  (error) => Promise.reject(error),
);

// Normalize array responses - handle multiple response formats
const normalizeArrayResponse = (data: any): any => {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    // Only a list wrapper ({items, total, page}) is unwrapped; a response holding several
    // arrays (e.g. statement-sync preview: statements + accounts) is a real object.
    if (Object.values(data).filter(Array.isArray).length > 1) return data;
    if (Array.isArray(data.data)) return data.data;
    if (Array.isArray(data.accounts)) return data.accounts;
    if (Array.isArray(data.items)) return data.items;
  }
  return data;
};

// Response interceptor - unwraps response.data.data automatically (backend wraps in {success, data, message, timestamp})
api.interceptors.response.use(
  (response) => {
    if (isAuthUrl(response.config.url)) releaseGate();
    // Backend wraps responses in {success, data, message, timestamp}
    // We need to extract the actual data from the wrapper
    const responseData = response.data;

    // Check if response is wrapped in our backend format
    if (
      responseData &&
      typeof responseData === 'object' &&
      'success' in responseData &&
      'data' in responseData
    ) {
      // Return the unwrapped data, normalized for arrays (could be array, object, or primitive)
      return normalizeArrayResponse(responseData.data);
    }

    // Fallback: return response.data as-is, normalized for arrays
    return normalizeArrayResponse(responseData);
  },
  async (error: AxiosError) => {
    const originalRequest = error.config;

    // Handle timeout errors explicitly
    if (error.code === TIMEOUT_ERROR_CODE) {
      console.error('Request timeout:', error.message);
      return Promise.reject(new Error('Request timed out. Please try again.'));
    }

    // Don't retry if:
    // 1. Already retried (_retry flag is set)
    // 2. Request is to the refresh endpoint itself (prevent infinite loop)
    // 3. Request is to login/register endpoints
    const isRefreshEndpoint = originalRequest.url?.includes('/auth/refresh');
    const isAuthEndpoint =
      originalRequest.url?.includes('/auth/login') ||
      originalRequest.url?.includes('/auth/register');

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !isRefreshEndpoint &&
      !isAuthEndpoint
    ) {
      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            originalRequest.withCredentials = true;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Attempt to refresh token using cookie-based refresh endpoint
        await axios.post(
          `${API_CONFIG.baseURL}${API_CONFIG.endpoints.auth.refresh}`,
          {},
          { withCredentials: true },
        );

        // Refresh succeeded, process queued requests
        processQueue();
        isRefreshing = false;

        // Retry the original request with new cookie
        originalRequest.withCredentials = true;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError);
        isRefreshing = false;
        releaseGate();
        if (isSessionOver(refreshError)) endSession();
        return Promise.reject(refreshError);
      }
    }

    if (isRefreshEndpoint && isSessionOver(error)) endSession();

    if (isAuthUrl(originalRequest.url)) releaseGate();
    return Promise.reject(error);
  },
);

// Re-export for convenience
export type { ApiResponse };

// Re-export consolidated response types from api.types
export type {
  SuccessResponse,
  ErrorResponse,
  ErrorResponseDetailed,
  ApiResponse as ApiResponseType,
  OperationResult,
  ApiMetadata,
  ApiCallOptions,
  ServiceResult,
  PaginatedResponse,
} from '@/types/api.types';
