import LogsPage from './pages/LogsPage';

export default function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Watchtower</h1>
        <p>Log aggregation and anomaly alerting</p>
      </header>
      <main>
        <LogsPage />
      </main>
    </div>
  );
}
