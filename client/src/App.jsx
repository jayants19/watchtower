import { useState } from 'react';
import DashboardPage from './pages/DashboardPage';
import LogsPage from './pages/LogsPage';

const TABS = ['Dashboard', 'Logs'];

export default function App() {
  const [tab, setTab] = useState('Dashboard');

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
          </button>
        ))}
      </nav>

      <main>{tab === 'Dashboard' ? <DashboardPage /> : <LogsPage />}</main>
    </div>
  );
}