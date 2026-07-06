import type { ApiErrorDto } from '@automationhub/shared';
import { useAuthStore } from '@/stores/auth.store';

const API_BASE = `${import.meta.env.VITE_API_URL ?? 'http://localhost:4000'}/api`;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly body?: ApiErrorDto,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  /** Skip the automatic org header (e.g. creating the first org). */
  skipOrg?: boolean;
  signal?: AbortSignal;
}

let refreshPromise: Promise<string | null> | null = null;

/** Single-flight refresh so concurrent 401s share one refresh round-trip. */
async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) return null;
        const data = (await res.json()) as { accessToken: string };
        useAuthStore.getState().setAccessToken(data.accessToken);
        return data.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function buildHeaders(skipOrg: boolean, hasBody: boolean): Headers {
  const headers = new Headers();
  if (hasBody) headers.set('Content-Type', 'application/json');
  const { accessToken, activeOrgId } = useAuthStore.getState();
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  if (!skipOrg && activeOrgId) headers.set('X-Organization-Id', activeOrgId);
  return headers;
}

async function parseError(res: Response): Promise<ApiError> {
  let body: ApiErrorDto | undefined;
  try {
    body = (await res.json()) as ApiErrorDto;
  } catch {
    body = undefined;
  }
  const message = Array.isArray(body?.message)
    ? body.message.join(', ')
    : (body?.message ?? res.statusText);
  return new ApiError(res.status, message, body);
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, skipOrg = false, signal } = options;
  const hasBody = body !== undefined;

  const send = () =>
    fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers: buildHeaders(skipOrg, hasBody),
      body: hasBody ? JSON.stringify(body) : undefined,
      signal,
    });

  let res = await send();

  // Transparent refresh + retry on expired access token.
  if (res.status === 401) {
    const token = await refreshAccessToken();
    if (token) {
      res = await send();
    } else {
      useAuthStore.getState().setUnauthenticated();
    }
  }

  if (!res.ok) throw await parseError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => apiRequest<T>(path, { signal }),
  post: <T>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { method: 'POST', body, ...opts }),
  patch: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown) => apiRequest<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: 'DELETE' }),
};

export { API_BASE };
