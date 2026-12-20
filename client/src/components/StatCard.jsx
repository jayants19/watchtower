export default function StatCard({ label, value, danger = false }) {
  return (
    <div className={`stat-card ${danger ? 'danger' : ''}`}>
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}