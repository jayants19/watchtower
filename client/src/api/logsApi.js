const BASE = '/api/logs';

const buildQuery = (params) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) qs.set(key, value);
  });
  return qs.toString();
};

export const request = async (url, options) => {
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = body.errors
      ? body.errors.map((e) => e.message).join(', ')
      : body.message || 'Request failed';
    throw new Error(message);
  }
  return body;
};

export const fetchLogs = (params, signal) =>
  request(`${BASE}?${buildQuery(params)}`, { signal });

export const fetchServices = () => request(`${BASE}/services`);
