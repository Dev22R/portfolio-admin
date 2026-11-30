import { apiRequest } from '@/lib/apiClient';

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      qs.set(key, String(value));
    }
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

/**
 * Contact messages API (/api/v1/admin/messages).
 */
export const messagesApi = {
  /**
   * @param {{ page?: number, limit?: number, status?: string, search?: string, from?: string, to?: string }} [params]
   */
  list(params = {}) {
    return apiRequest(`/admin/messages${buildQuery(params)}`, {
      method: 'GET',
    });
  },
};
