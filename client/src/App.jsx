import { useEffect, useState } from 'react';
import DashboardPage from './pages/DashboardPage';
import LogsPage from './pages/LogsPage';
import AlertsPage from './pages/AlertsPage';

const TABS = ['Dashboard', 'Logs', 'Alerts'];

export default function App() {
  const [tab, setTab] = useState('Dashboard');
  const [openCount, setOpenCount] = useState(0);

  const loadOpenCount = async () => {
    try {
      const res = await fetch('/api/alerts');
      if (!res.ok) return;
      const json = await res.json();
      setOpenCount(json.openCount ?? json.data?.openCount ?? 0);
    } catch {
      // Ignore polling errors while backend is restarting
    }
  };

  useEffect(() => {
    loadOpenCount();
    const id = setInterval(loadOpenCount, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>Watchtower</h1>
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
            {t === 'Alerts' && openCount > 0 && (
              <span className="badge badge-error" style={{ marginLeft: '6px' }}>
                {openCount}
              </span>
            )}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'Dashboard' && <DashboardPage />}
        {tab === 'Logs' && <LogsPage />}
        {tab === 'Alerts' && (
  <AlertsPage
    onOpenCountChange={loadOpenCount}
    onAlertChange={loadOpenCount}
  />
)}

      </main>
    </div>
  );
}
