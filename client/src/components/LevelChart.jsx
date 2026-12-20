import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Cell,
} from 'recharts';
import { LOG_LEVELS } from '../utils/constants';

const COLORS = {
  DEBUG: '#64748b', INFO: '#0ea5e9', WARN: '#f59e0b', ERROR: '#ef4444', FATAL: '#a855f7',
};

export default function LevelChart({ byLevel }) {
  const rows = LOG_LEVELS.map((level) => ({ level, count: byLevel[level] || 0 }));

  return (
    <div className="panel">
      <h3>Logs by level</h3>
      <div className="chart-box">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="level" stroke="#94a3b8" fontSize={12} />
            <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: '#1e293b', border: '1px solid #334155' }}
              cursor={{ fill: '#33415555' }}
            />
            <Bar dataKey="count" name="Logs">
              {rows.map((r) => (
                <Cell key={r.level} fill={COLORS[r.level]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}