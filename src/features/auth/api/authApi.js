import { apiRequest } from '@/lib/apiClient';

/**
 * Auth API calls mapped to /api/v1/auth/*.
 */
export const authApi = {
  /**
   * @param {{ email: string, password: string }} credentials
   */
  login(credentials) {
    return apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
      skipAuthRefresh: true,
    });
  },

  me() {
    return apiRequest('/auth/me', {
      method: 'GET',
    });
  },

  logout() {
    return apiRequest('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    });
  },

  /**
   * @param {{ email: string }} payload
   */
  forgotPassword(payload) {
    return apiRequest('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
  },

  /**
   * @param {{ email: string, otp: string, newPassword: string }} payload
   */
  resetPassword(payload) {
    return apiRequest('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
      skipAuthRefresh: true,
    });
  },
};
