import { request } from './logsApi';

const json = (method, body) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const fetchAlerts = ({ status = '', page = 1, limit = 10 } = {}, signal) => {
  const qs = new URLSearchParams({ page, limit });
  if (status) qs.set('status', status);
  return request(`/api/alerts?${qs.toString()}`, { signal });
};

export const acknowledgeAlert = (id) => request(`/api/alerts/${id}/acknowledge`, { method: 'PATCH' });

export const fetchRules = () => request('/api/rules');
export const createRule = (payload) => request('/api/rules', json('POST', payload));
export const updateRule = (id, payload) => request(`/api/rules/${id}`, json('PUT', payload));
export const deleteRule = (id) => request(`/api/rules/${id}`, { method: 'DELETE' });