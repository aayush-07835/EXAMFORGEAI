import type { ApiError, ApiResponse } from '../types';

/**
 * Centralized HTTP client for the C REST backend.
 */
export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
  isDemoMode: (import.meta.env.VITE_APP_MODE || 'api') === 'demo',
  timeoutMs: 180000,
};

const TOKEN_KEY = 'examforge_session_token_v1';
let authToken: string | null = (() => {
  try { return window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY); }
  catch { return null; }
})();

export function setAuthToken(token: string | null): void {
  authToken = token;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
  } catch { /* The in-memory token remains usable for this tab. */ }
}

export function setAuthTokenPersistence(token: string | null, remember: boolean): void {
  authToken = token;
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.sessionStorage.removeItem(TOKEN_KEY);
    if (token) (remember ? window.localStorage : window.sessionStorage).setItem(TOKEN_KEY, token);
  } catch { /* The in-memory token remains usable for this tab. */ }
}

export function getAuthToken(): string | null {
  return authToken;
}

export class HttpClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(err: ApiError) {
    super(err.message);
    this.name = 'HttpClientError';
    this.status = err.status;
    this.code = err.code;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);

  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new HttpClientError({
        success: false,
        code: payload?.code || 'HTTP_ERROR',
        message: payload?.message || `Request failed with status ${response.status}`,
        status: response.status,
      });
    }

    return payload as ApiResponse<T>;
  } catch (error) {
    if (error instanceof HttpClientError) {
      throw error;
    }
    throw new HttpClientError({
      success: false,
      code: 'NETWORK_ERROR',
      message: error instanceof DOMException && error.name === 'AbortError'
        ? 'The request timed out. Please try again.'
        : error instanceof Error ? error.message : 'Unable to reach backend server',
      status: 0,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export const apiClient = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body ?? {}),
    }),
  postForm: <T>(endpoint: string, body: FormData, headers: HeadersInit = {}) =>
    request<T>(endpoint, { method: 'POST', body, headers }),
  put: <T>(endpoint: string, body?: unknown) =>
    request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body ?? {}),
    }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};

export function wrapDemoResponse<T>(data: T, message?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    message,
    timestamp: new Date().toISOString(),
  };
}
