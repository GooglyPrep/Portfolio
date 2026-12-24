import type { ContactMessage, PortfolioData } from '../types/portfolio';

export interface AdminStatus {
  configured: boolean;
  envManaged: boolean;
  authenticated: boolean;
}

export interface AuthSessionResponse {
  token: string;
  expiresAt: number;
  envManaged: boolean;
}

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(url, { ...options, headers });
  let payload: Record<string, unknown> = {};
  try {
    payload = (await res.json()) as Record<string, unknown>;
  } catch {
    // Non-JSON response
  }
  if (!res.ok) {
    const message = typeof payload.error === 'string' ? payload.error : `Request failed (${res.status})`;
    throw new ApiError(message, res.status);
  }
  return payload as T;
}

export { ApiError };

export async function fetchPublicPortfolio(): Promise<{ data: Partial<PortfolioData> | null; updatedAt: string | null }> {
  return requestJson('/api/portfolio');
}

export async function submitPublicMessage(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ok: boolean; id: string }> {
  return requestJson('/api/messages', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchAdminStatus(token?: string | null): Promise<AdminStatus> {
  return requestJson('/api/admin/status', {}, token);
}

export async function setupAdminPassword(password: string): Promise<AuthSessionResponse> {
  return requestJson('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function loginAdmin(password: string): Promise<AuthSessionResponse> {
  return requestJson('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export async function logoutAdmin(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await requestJson('/api/admin/logout', { method: 'POST' }, token);
  } catch {
    // Ignore logout errors while clearing client memory state
  }
}

export async function changeAdminPassword(
  token: string,
  currentPassword: string,
  newPassword: string
): Promise<{ ok: boolean }> {
  return requestJson(
    '/api/admin/change-password',
    {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    },
    token
  );
}

export async function savePortfolioToServer(
  token: string,
  data: PortfolioData
): Promise<{ ok: boolean; updatedAt: string }> {
  return requestJson(
    '/api/portfolio',
    {
      method: 'PUT',
      body: JSON.stringify({ data }),
    },
    token
  );
}

export async function resetPortfolioOnServer(token: string): Promise<{ ok: boolean }> {
  return requestJson('/api/portfolio', { method: 'DELETE' }, token);
}

export async function fetchAdminMessages(token: string): Promise<{ messages: ContactMessage[] }> {
  return requestJson('/api/messages', {}, token);
}

export async function updateMessageReadOnServer(
  token: string,
  id: string,
  read: boolean
): Promise<{ ok: boolean; message: ContactMessage }> {
  return requestJson(
    `/api/messages/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ read }),
    },
    token
  );
}

export async function deleteMessageOnServer(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/messages/${encodeURIComponent(id)}`, { method: 'DELETE' }, token);
}

export async function clearMessagesOnServer(token: string): Promise<{ ok: boolean }> {
  return requestJson('/api/messages', { method: 'DELETE' }, token);
}
