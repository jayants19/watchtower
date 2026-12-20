import { useEffect, useState } from 'react';
import { fetchStats } from '../api/statsApi';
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
const REFRESH_MS = 10000;

export default function DashboardPage() {
  const [hours, setHours] = useState(24);
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let controller;

    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const data = await fetchStats(hours, controller.signal);
        setStats(data);
        setError('');
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      }
    };

    setStats(null);
    load();
    const timer = setInterval(load, REFRESH_MS);

    return () => {
      clearInterval(timer);
      controller?.abort();
    };
  }, [hours]);

  return (
    <section>
      <div className="dash-head">
        <select value={hours} onChange={(e) => setHours(Number(e.target.value))}>
          {RANGES.map((r) => (
            <option key={r.hours} value={r.hours}>{r.label}</option>
          ))}
        </select>
        <small>Auto-refreshes every 10 seconds</small>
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