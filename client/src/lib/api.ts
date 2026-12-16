/**
 * Fetch wrapper: attaches the in-memory access token, refreshes it once on 401
 * (single-flight, so parallel requests share one refresh) and normalises errors.
 */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

let accessToken: string | null = null;
let refreshing: Promise<boolean> | null = null;
const listeners = new Set<(token: string | null) => void>();

export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) {
    accessToken = token;
    listeners.forEach((l) => l(token));
  },
  subscribe(fn: (token: string | null) => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

async function parse(res: Response) {
  if (res.status === 204) return null;
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

export async function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
    .then(async (res) => {
      if (!res.ok) {
        tokenStore.set(null);
        return false;
      }
      const body = await res.json();
      tokenStore.set(body.accessToken);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

type Options = Omit<RequestInit, 'body'> & { body?: unknown; auth?: boolean };

export async function api<T = unknown>(path: string, { body, auth = true, headers, ...init }: Options = {}): Promise<T> {
  const isForm = body instanceof FormData;
  const run = () =>
    fetch(`/api${path}`, {
      credentials: 'include',
      ...init,
      headers: {
        ...(isForm || body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(auth && accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });

  let res: Response;
  try {
    res = await run();
    if (res.status === 401 && auth && (await refreshSession())) res = await run();
  } catch {
    throw new ApiError(0, 'NETWORK', 'Check your connection and try again.');
  }
  const data = await parse(res).catch(() => null);
  if (!res.ok) {
    const err = data?.error ?? {};
    throw new ApiError(res.status, err.code ?? 'UNKNOWN', err.message ?? 'Something went wrong. Please try again.', err.details);
  }
  return data as T;
}
