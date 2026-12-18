const TOKEN_KEY = 'hifz_teacher_token_v1';
const TOKEN_COOKIE_KEY = 'td_token_backup';
const TEN_YEARS_SEC = 10 * 365 * 24 * 60 * 60;

export interface TeacherUser {
  id: string;
  fullName: string;
  academyName: string;
  email: string;
  phone?: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface WorkspaceData {
  studentList: string[];
  draftState: Record<string, any>;
  savedSessions: any[];
  updatedAt: string;
}

function readCookieToken(): string | null {
  try {
    const pairs = document.cookie ? document.cookie.split(';') : [];
    for (const pair of pairs) {
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const k = pair.slice(0, idx).trim();
      if (k === TOKEN_COOKIE_KEY) {
        const val = decodeURIComponent(pair.slice(idx + 1).trim());
        return val || null;
      }
    }
  } catch {}
  return null;
}

export function getStoredToken(): string | null {
  try {
    const ls = localStorage.getItem(TOKEN_KEY);
    if (ls) return ls;
  } catch {}
  const fromCookie = readCookieToken();
  if (fromCookie) {
    try {
      localStorage.setItem(TOKEN_KEY, fromCookie);
    } catch {}
    return fromCookie;
  }
  return null;
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
  try {
    if (token) {
      document.cookie = `${TOKEN_COOKIE_KEY}=${encodeURIComponent(token)}; Path=/; Max-Age=${TEN_YEARS_SEC}; SameSite=Lax`;
    } else {
      document.cookie = `${TOKEN_COOKIE_KEY}=; Path=/; Max-Age=0; SameSite=Lax`;
    }
  } catch {
    // ignore cookie errors
  }
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(path, { ...options, headers, credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const api = {
  health: () => apiFetch<{ ok: boolean; status: string; storage: string }>('/api/health'),

  register: (payload: {
    fullName: string;
    academyName?: string;
    email: string;
    phone?: string;
    password: string;
  }) =>
    apiFetch<{ token: string; teacher: TeacherUser }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; teacher: TeacherUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updatePhone: (phone: string) =>
    apiFetch<{ ok: boolean; phone: string }>('/api/auth/phone', {
      method: 'PUT',
      body: JSON.stringify({ phone }),
    }),

  forgotPassword: (phone: string) =>
    apiFetch<{ ok: boolean; delivery: 'sms' | 'instant'; maskedPhone: string; demoOtp?: string }>(
      '/api/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ phone }),
      }
    ),

  verifyOtp: (phone: string, otp: string) =>
    apiFetch<{ ok: boolean; resetToken: string }>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, otp }),
    }),

  resetPassword: (resetToken: string, newPassword: string) =>
    apiFetch<{ ok: boolean }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ resetToken, newPassword }),
    }),

  me: () => apiFetch<{ teacher: TeacherUser; token?: string }>('/api/auth/me'),

  logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  getWorkspace: () => apiFetch<WorkspaceData>('/api/workspace'),

  saveStudents: (studentList: string[]) =>
    apiFetch<{ ok: boolean; updatedAt: string }>('/api/workspace/students', {
      method: 'PUT',
      body: JSON.stringify({ studentList }),
    }),

  saveDraft: (draftState: Record<string, any>) =>
    apiFetch<{ ok: boolean; updatedAt: string }>('/api/workspace/draft', {
      method: 'PUT',
      body: JSON.stringify({ draftState }),
    }),

  saveSession: (session: any) =>
    apiFetch<{ ok: boolean; updatedAt: string }>('/api/sessions', {
      method: 'POST',
      body: JSON.stringify({ session }),
    }),

  deleteSession: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
