const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiService {
  getAccessToken() {
    return localStorage.getItem('finora_access_token');
  }

  getRefreshToken() {
    return localStorage.getItem('finora_refresh_token');
  }

  setTokens(accessToken, refreshToken) {
    if (accessToken) localStorage.setItem('finora_access_token', accessToken);
    if (refreshToken) localStorage.setItem('finora_refresh_token', refreshToken);
  }

  clearAuth() {
    localStorage.removeItem('finora_access_token');
    localStorage.removeItem('finora_refresh_token');
    localStorage.removeItem('finora_user');
  }

  async request(endpoint, options = {}, isRetry = false) {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    const token = this.getAccessToken();

    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers
      });

      const data = await response.json().catch(() => ({}));

      // Handle 401 Token Expiration & Auto Refresh
      if (response.status === 401 && !isRetry && this.getRefreshToken() && !endpoint.includes('/auth/login') && !endpoint.includes('/auth/refresh')) {
        const refreshed = await this.refreshTokens();
        if (refreshed) {
          return this.request(endpoint, options, true);
        } else {
          this.clearAuth();
          window.dispatchEvent(new CustomEvent('finora-auth-logout'));
        }
      }

      if (!response.ok) {
        const error = new Error(data.message || 'API so\'rovida xatolik yuz berdi');
        error.status = response.status;
        error.data = data;
        error.code = data.code;
        throw error;
      }

      return data;
    } catch (err) {
      if (err.status) throw err;
      throw new Error(err.message || 'Tarmoq xatosi yuz berdi', { cause: err });
    }
  }

  async refreshTokens() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) return false;

    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });

      const result = await res.json();
      if (res.ok && result.success && result.data?.accessToken) {
        this.setTokens(result.data.accessToken, result.data.refreshToken);
        if (result.data.user) {
          localStorage.setItem('finora_user', JSON.stringify(result.data.user));
        }
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(url, { method: 'GET' });
  }

  post(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify(body)
    });
  }

  put(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body)
    });
  }

  patch(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
  }

  delete(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  }
}

export const api = new ApiService();
