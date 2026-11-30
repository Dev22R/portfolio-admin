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

  /**
   * @param {string} id
   */
  markRead(id) {
    return apiRequest(`/admin/messages/read?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
    });
  },

  /**
   * @param {string[]} ids
   */
  markManyRead(ids) {
    return apiRequest('/admin/messages/read/bulk', {
      method: 'PATCH',
      body: JSON.stringify({ ids }),
    });
  },

  markAllRead() {
    return apiRequest('/admin/messages/read/all', {
      method: 'PATCH',
    });
  },

  /**
   * @param {string} id
   */
  deleteOne(id) {
    return apiRequest(`/admin/messages?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  /**
   * @param {string[]} ids
   */
  deleteMany(ids) {
    return apiRequest('/admin/messages/delete/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  deleteAll() {
    return apiRequest('/admin/messages/all?confirm=DELETE_ALL', {
      method: 'DELETE',
    });
  },
};
