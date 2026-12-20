import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
} from 'recharts';

const formatLabel = (iso, hours) => {
  const d = new Date(iso);
  return hours > 24
    ? d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit' })
    : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export default function ErrorsChart({ data, hours }) {
  const rows = data.map((p) => ({ ...p, label: formatLabel(p.time, hours) }));

  return (
    <div className="panel">
      <h3>Log volume and errors over time</h3>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} minTickGap={24} />
            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
            <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155' }} />
            <Legend />
            <Area type="monotone" dataKey="total" name="All logs" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.2} />
            <Area type="monotone" dataKey="errors" name="Errors" stroke="#f87171" fill="#f87171" fillOpacity={0.35} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}