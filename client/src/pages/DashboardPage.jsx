import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchStats } from '../api/statsApi';
import useSocketEvent from '../hooks/useSocketEvent';
import useThrottledCallback from '../hooks/useThrottledCallback';
import StatCard from '../components/StatCard';
import ErrorsChart from '../components/ErrorsChart';
import LevelChart from '../components/LevelChart';
import ServiceTable from '../components/ServiceTable';

const RANGES = [
  { label: 'Last 1 hour', hours: 1 },
  { label: 'Last 6 hours', hours: 6 },
  { label: 'Last 24 hours', hours: 24 },
  { label: 'Last 7 days', hours: 168 },
];
const SAFETY_REFRESH_MS = 60000;

export default function DashboardPage() {
  const [hours, setHours] = useState(24);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const controllerRef = useRef(null);

  const load = useCallback(async () => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const data = await fetchStats(hours, controller.signal);
      setStats(data);
      setError('');
    } catch (err) {
      if (err.name !== 'AbortError') setError(err.message);
    }
  }, [hours]);

  useEffect(() => {
    setStats(null);
    load();
    const timer = setInterval(load, SAFETY_REFRESH_MS);
    return () => {
      clearInterval(timer);
      controllerRef.current?.abort();
    };
  }, [load]);

  // Live updates: at most one refetch per second, and a refetch after reconnecting
  const throttledLoad = useThrottledCallback(load, 1000);
  useSocketEvent('log:new', throttledLoad);
  useSocketEvent('connect', load);

  return (
    <section>
      <div className="dash-head">
        <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {RANGES.map((r) => (
            <option key={r.hours} value={r.hours}>{r.label}</option>
          ))}
        </select>
        <small>Updates live as logs arrive</small>
      </div>

      {error && !stats && <div className="state state-error">Error: {error}</div>}
      {!error && !stats && <div className="state">Loading dashboard...</div>}

      {stats && (
        <>
          <div className="stat-grid">
            <StatCard label="Total logs" value={stats.summary.total} />
            <StatCard label="Errors (ERROR + FATAL)" value={stats.summary.errors} danger />
            <StatCard label="Error rate" value={`${stats.summary.errorRate}%`} danger={stats.summary.errorRate > 10} />
            <StatCard label="Active services" value={stats.summary.services} />
          </div>

          <ErrorsChart data={stats.timeline} hours={hours} />

          <div className="two-col">
            <LevelChart byLevel={stats.byLevel} />
            <ServiceTable services={stats.byService} />
          </div>
        </>
      )}
    </section>
  );
}