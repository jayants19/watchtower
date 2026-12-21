const formatTime = (iso) => new Date(iso).toLocaleString();

export default function AlertList({ alerts, loading, error, onAcknowledge }) {
  if (error) return <div className="state state-error">Error: {error}</div>;
  if (loading && alerts.length === 0) return <div className="state">Loading alerts...</div>;
  if (alerts.length === 0) return <div className="state">No alerts here. Everything looks quiet.</div>;

  return (
    <div className="alert-list">
      {alerts.map((a) => (
        <div key={a._id} className={`alert-item ${a.status}`}>
          <div className="alert-main">
                        <div className="alert-title">
              <span className={`badge badge-${a.status}`}>{a.status}</span>
              {a.type === 'anomaly' && (
                <span className="badge badge-anomaly">anomaly · z {a.zScore}</span>
              )}
              <strong>{a.ruleName}</strong>
              <span className="muted">{a.service}</span>
            </div>

            <div className="alert-message">{a.message}</div>
            <div className="muted small">
              Triggered {formatTime(a.triggeredAt)}
              {a.acknowledgedAt && ` · Acknowledged ${formatTime(a.acknowledgedAt)}`}
            </div>
          </div>
          {a.status === 'open' && (
            <button className="btn" onClick={() => onAcknowledge(a._id)}>Acknowledge</button>
          )}
        </div>
      ))}
    </div>
  );
}