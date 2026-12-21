import { describe, test, expect, vi, afterEach } from 'vitest';
import { fetchLogs, request } from './logsApi';

const mockFetch = (response) => {
  const fn = vi.fn().mockResolvedValue(response);
  vi.stubGlobal('fetch', fn);
  return fn;
};

afterEach(() => vi.unstubAllGlobals());

describe('logsApi', () => {
  test('builds the query string and skips empty values', async () => {
    const fetchMock = mockFetch({ ok: true, json: async () => ({ data: [] }) });
    await fetchLogs({ service: '', q: 'timeout', level: '', page: 1 });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/logs?q=timeout&page=1');
  });

  test('joins server validation messages into one error', async () => {
    mockFetch({
      ok: false,
      json: async () => ({ errors: [{ message: 'service is required' }, { message: 'level is invalid' }] }),
    });
    await expect(request('/api/logs')).rejects.toThrow('service is required, level is invalid');
  });

  test('falls back to a generic message when the response is not JSON', async () => {
    mockFetch({ ok: false, json: () => Promise.reject(new Error('not json')) });
    await expect(request('/api/logs')).rejects.toThrow('Request failed');
  });
});