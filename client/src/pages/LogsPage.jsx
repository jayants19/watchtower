import { useEffect, useState } from 'react';
import { fetchLogs, fetchServices } from '../api/logsApi';
import useDebounce from '../hooks/useDebounce';
import useSocketEvent from '../hooks/useSocketEvent';
import FilterBar from '../components/FilterBar';
import LogTable from '../components/LogTable';
import Pagination from '../components/Pagination';

const INITIAL_FILTERS = { service: '', levels: [], q: '', from: '', to: '', order: 'desc' };
const LIMIT = 20;

export default function LogsPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [newCount, setNewCount] = useState(0);

  const debouncedQ = useDebounce(filters.q, 400);

  useSocketEvent('log:new', () => setNewCount((c) => c + 1));

  const handleFilterChange = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    setPage(1);
  };

  useEffect(() => {
    fetchServices()
      .then((res) => setServices(res.data))
      .catch(() => {});
  }, [reloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setNewCount(0);

    fetchLogs(
      {
        service: filters.service,
        level: filters.levels.join(','),
        q: debouncedQ,
        from: filters.from ? new Date(filters.from).toISOString() : '',
        to: filters.to ? new Date(filters.to).toISOString() : '',
        order: filters.order,
        page,
        limit: LIMIT,
      },
      controller.signal
    )
      .then((res) => {
        setLogs(res.data);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters.service, filters.levels, debouncedQ, filters.from, filters.to, filters.order, page, reloadKey]);

  return (
    <section>
      <FilterBar
        filters={filters}
        services={services}
        onChange={handleFilterChange}
        onReset={() => { setFilters(INITIAL_FILTERS); setPage(1); }}
        onRefresh={() => setReloadKey((k) => k + 1)}
      />
      {newCount > 0 && (
        <button
          type="button"
          className="new-banner"
          onClick={() => { setPage(1); setReloadKey((k) => k + 1); }}
        >
          {newCount} new {newCount === 1 ? 'log' : 'logs'} arrived. Click to load
        </button>
      )}
      <LogTable logs={logs} loading={loading} error={error} />
      <Pagination pagination={pagination} onPageChange={setPage} />
    </section>
  );
}