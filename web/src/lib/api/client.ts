import axios, { AxiosRequestConfig } from "axios";

// Backend base URL, trailing slash stripped (same rule as the mobile app).
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").trim().replace(/\/$/, "");

export const isApiConfigured = API_BASE_URL.length > 0;

// Where API calls are sent from the browser. Normally the backend itself; with
// NEXT_PUBLIC_API_PROXY=1 it is this website's own /backend path, which next.config.ts forwards to
// the backend (keeps the sign-in cookie first-party when the backend is on another site).
const REQUEST_BASE_URL = process.env.NEXT_PUBLIC_API_PROXY === "1" ? "/backend" : API_BASE_URL;

// ── Access token: kept in memory only ────────────────────────────────────────
// The refresh token is never visible to JavaScript on the web — the backend keeps it in an
// httpOnly cookie. Reloading the page therefore drops this variable and AuthContext gets a new
// access token by calling /auth/refresh (the browser attaches the cookie automatically).
let accessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

// ── Types ────────────────────────────────────────────────────────────────────
// Every backend endpoint answers { success, data, error }.
export type ApiResult<T> = {
  success: boolean;
  data: T | null;
  error: string | null;
};

type RequestOptions = {
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  // Milliseconds; only for slow calls such as video uploads (the default is 15 seconds).
  timeout?: number;
  // A request body for DELETE (the only call that needs one is removing a member).
  body?: unknown;
};

// ── Axios instance ───────────────────────────────────────────────────────────
const axiosInstance = axios.create({
  baseURL: REQUEST_BASE_URL,
  headers: { "Content-Type": "application/json", Accept: "application/json", "X-Client": "web" },
  // Lets the browser send/receive the httpOnly refresh cookie on cross-origin calls.
  withCredentials: true,
  timeout: 15000,
});

// Attach the in-memory access token to every request.
axiosInstance.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

// ── Silent refresh ───────────────────────────────────────────────────────────
// Refresh tokens are single-use (the server rotates them), so concurrent callers must share ONE
// network call — otherwise the loser's failure would log the user out. Same pattern as the app.
export interface RefreshResult {
  success: boolean;
  accessToken: string | null;
}

let inFlightRefresh: Promise<RefreshResult> | null = null;

async function performRefresh(): Promise<RefreshResult> {
  try {
    // Empty body: the backend reads the refresh token from the httpOnly cookie.
    const res = await axiosInstance.post("/auth/refresh", {});
    const token: string | undefined = res.data?.data?.accessToken;
    if (token) {
      setAccessToken(token);
      return { success: true, accessToken: token };
    }
  } catch {
    // No cookie, or it is expired/revoked — the user simply has to sign in again.
  }
  setAccessToken(null);
  return { success: false, accessToken: null };
}

export function refreshAccessToken(): Promise<RefreshResult> {
  if (!inFlightRefresh) {
    inFlightRefresh = performRefresh().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

// On a 401, refresh once and replay the request. Auth endpoints are skipped to avoid loops.
axiosInstance.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config as (AxiosRequestConfig & { _isRetry?: boolean }) | undefined;
    const url = original?.url ?? "";
    const isAuthRoute =
      url.includes("/auth/login") || url.includes("/auth/signup") || url.includes("/auth/refresh");

    if (err.response?.status === 401 && original && !original._isRetry && !isAuthRoute) {
      original._isRetry = true;
      const refreshed = await refreshAccessToken();
      if (refreshed.success) return axiosInstance(original);
      return Promise.reject(new Error("Session expired, please sign in again"));
    }
    return Promise.reject(err);
  },
);

// ── Core request: never throws, always returns an ApiResult ─────────────────
export async function apiRequest<T>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  if (!isApiConfigured) {
    return { success: false, data: null, error: "API not configured. Set NEXT_PUBLIC_API_URL." };
  }
  try {
    const res = await axiosInstance.request<{ data?: T } | T>({
      method,
      url: path,
      data: body,
      params: options.query,
      headers: options.headers,
      signal: options.signal,
      timeout: options.timeout,
    });
    const payload = (res.data as { data?: T })?.data ?? (res.data as T);
    return { success: true, data: payload, error: null };
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const message = err.response?.data?.error ?? err.response?.data?.message ?? err.message;
      return { success: false, data: null, error: message };
    }
    return { success: false, data: null, error: err instanceof Error ? err.message : "Network error" };
  }
}

export const apiClient = {
  get: <T>(path: string, opts?: RequestOptions) => apiRequest<T>("GET", path, undefined, opts),
  post: <T>(path: string, body?: unknown, opts?: RequestOptions) => apiRequest<T>("POST", path, body, opts),
  patch: <T>(path: string, body?: unknown, opts?: RequestOptions) => apiRequest<T>("PATCH", path, body, opts),
  put: <T>(path: string, body?: unknown, opts?: RequestOptions) => apiRequest<T>("PUT", path, body, opts),
  delete: <T>(path: string, opts?: RequestOptions) => apiRequest<T>("DELETE", path, opts?.body, opts),
};

// Image URLs from the backend are relative (e.g. /uploads/x.jpg) — make them absolute.
export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}
