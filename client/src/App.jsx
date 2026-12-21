import { useCallback, useEffect, useState } from 'react';
import DashboardPage from './pages/DashboardPage';
import LogsPage from './pages/LogsPage';
import AlertsPage from './pages/AlertsPage';
import { fetchAlerts } from "./api/alertApi";

import useSocketEvent from './hooks/useSocketEvent';
import useConnectionStatus from './hooks/useConnectionStatus';

const TABS = ['Dashboard', 'Logs', 'Alerts'];

export default function App() {
  const [tab, setTab] = useState('Dashboard');
  const [openCount, setOpenCount] = useState(0);
  const connected = useConnectionStatus();

  const refreshOpenCount = useCallback(() => {
    fetchAlerts({ status: 'open', limit: 1 })
      .then((res) => setOpenCount(res.openCount))
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshOpenCount();
    const timer = setInterval(refreshOpenCount, 60000); // safety net only
    return () => clearInterval(timer);
  }, [refreshOpenCount]);

  useSocketEvent('alert:new', refreshOpenCount);
  useSocketEvent('alert:updated', refreshOpenCount);
  useSocketEvent('connect', refreshOpenCount);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-row">
          <h1>Watchtower</h1>
          <span className={`live-pill ${connected ? 'on' : 'off'}`}>
            {connected ? 'Live' : 'Reconnecting...'}
          </span>
        </div>
        <p>Log aggregation and anomaly alerting</p>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
            {t === 'Alerts' && openCount > 0 && <span className="tab-badge">{openCount}</span>}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'Dashboard' && <DashboardPage />}
        {tab === 'Logs' && <LogsPage />}
        {tab === 'Alerts' && <AlertsPage onOpenCountChange={setOpenCount} />}
      </main>
    </div>
  );
}