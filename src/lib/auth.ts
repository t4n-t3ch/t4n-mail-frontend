import { api } from './api';
import type { AuthResponse, User } from '../types/api';

const TOKEN_KEY = 't4n_token';
const USER_KEY = 't4n_user';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw) as User; } catch { return null; }
}

export function setAuth(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return Boolean(getToken());
}

export async function login(email: string, password: string): Promise<AuthResponse> {
  const result = await api.post<AuthResponse>('/api/auth/login', { email, password });
  setAuth(result.token, result.user);
  return result;
}

export async function register(email: string, password: string, name: string): Promise<AuthResponse> {
  const result = await api.post<AuthResponse>('/api/auth/register', { email, password, name });
  setAuth(result.token, result.user);
  return result;
}

export async function logout() {
  try { await api.post('/api/auth/logout', {}); } catch { /* ignore */ }
  clearAuth();
  window.location.href = '/login';
}
