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
 * Visitor analytics API (/api/v1/admin/analytics).
 */
export const analyticsApi = {
  overview(params = {}) {
    return apiRequest(`/admin/analytics/overview${buildQuery(params)}`, { method: 'GET' });
  },

  pages(params = {}) {
    return apiRequest(`/admin/analytics/pages${buildQuery(params)}`, { method: 'GET' });
  },

  visitors(params = {}) {
    return apiRequest(`/admin/analytics/visitors${buildQuery(params)}`, { method: 'GET' });
  },

  visitorDetail(visitorId) {
    return apiRequest(`/admin/analytics/visitors/${encodeURIComponent(visitorId)}`, {
      method: 'GET',
    });
  },

  deleteVisitor(visitorId) {
    return apiRequest(`/admin/analytics/visitors/${encodeURIComponent(visitorId)}`, {
      method: 'DELETE',
    });
  },

  live() {
    return apiRequest('/admin/analytics/live', { method: 'GET' });
  },

  sources(params = {}) {
    return apiRequest(`/admin/analytics/sources${buildQuery(params)}`, { method: 'GET' });
  },
};
