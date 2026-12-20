const formatTime = (iso) => new Date(iso).toLocaleString();

export default function LogTable({ logs, loading, error }) {
  if (error) return <div className="state state-error">Error: {error}</div>;
  if (loading && logs.length === 0) return <div className="state">Loading logs...</div>;
  if (!loading && logs.length === 0) return <div className="state">No logs match these filters.</div>;

  return (
    <div className={`table-wrap ${loading ? 'dim' : ''}`}>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Level</th>
            <th>Service</th>
            <th>Message</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log._id}>
              <td className="nowrap">{formatTime(log.timestamp)}</td>
              <td><span className={`badge badge-${log.level.toLowerCase()}`}>{log.level}</span></td>
              <td className="nowrap">{log.service}</td>
              <td>{log.message}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
