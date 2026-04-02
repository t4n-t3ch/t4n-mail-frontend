const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('t4n_token');
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  workspaceId?: string
): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Inject workspaceId into path if provided as a placeholder
  const resolvedPath = workspaceId ? path.replace(':workspaceId', workspaceId) : path;

  const res = await fetch(`${BASE_URL}${resolvedPath}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new ApiError(res.status, body.error ?? 'Request failed');
  }

  if (res.status === 204) return undefined as unknown as T;
  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(path: string, workspaceId?: string) =>
    request<T>(path, { method: 'GET' }, workspaceId),

  post: <T>(path: string, body: unknown, workspaceId?: string) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }, workspaceId),

  postWithHeaders: async <T>(path: string, body: unknown): Promise<{ data: T; headers: Headers }> => {
    const token = getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}${path}`, { method: 'POST', headers, body: JSON.stringify(body) });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: 'Unknown error' }));
      throw new ApiError(res.status, err.error ?? 'Request failed');
    }
    const data = await res.json() as T;
    return { data, headers: res.headers };
  },

  patch: <T>(path: string, body: unknown, workspaceId?: string) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }, workspaceId),

  delete: <T>(path: string, workspaceId?: string) =>
    request<T>(path, { method: 'DELETE' }, workspaceId),
};

export { ApiError };
