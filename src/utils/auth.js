import { api } from '../services/api.js';

export function getStoredUser() {
  try {
    const raw = localStorage.getItem('finora_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated() {
  const token = localStorage.getItem('finora_access_token');
  const user = getStoredUser();
  return Boolean(token && user && user.status === 'active');
}

export function setAuthSession(user, accessToken, refreshToken) {
  if (user) {
    localStorage.setItem('finora_user', JSON.stringify(user));
  }
  if (accessToken) {
    localStorage.setItem('finora_access_token', accessToken);
  }
  if (refreshToken) {
    localStorage.setItem('finora_refresh_token', refreshToken);
  }
}

export async function clearAuthSession() {
  const refreshToken = localStorage.getItem('finora_refresh_token');
  try {
    if (refreshToken) {
      await api.post('/auth/logout', { refreshToken }).catch(() => {});
    }
  } finally {
    api.clearAuth();
    window.dispatchEvent(new CustomEvent('finora-auth-logout'));
  }
}

export function hasRole(requiredRoles = []) {
  const user = getStoredUser();
  if (!user) return false;
  return requiredRoles.includes(user.role);
}
