import { request } from './logsApi';

export const fetchStats = async (hours, signal) => {
  const body = await request(`/api/stats?hours=${hours}`, { signal });
  return body.data;
};