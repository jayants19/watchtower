import { LOG_LEVELS } from '../utils/constants';

export default function FilterBar({ filters, services, onChange, onReset, onRefresh }) {
  const toggleLevel = (level) => {
    const levels = filters.levels.includes(level)
      ? filters.levels.filter((l) => l !== level)
      : [...filters.levels, level];
    onChange({ levels });
  };

  return (
    <div className="filter-bar">
      <input
        type="text"
        placeholder="Search message..."
        value={filters.q}
        onChange={(e) => onChange({ q: e.target.value })}
      />

      <select value={filters.service} onChange={(e) => onChange({ service: e.target.value })}>
        <option value="">All services</option>
        {services.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>

      <div className="levels">
        {LOG_LEVELS.map((level) => (
          <label key={level} className={`level-chip ${filters.levels.includes(level) ? 'active' : ''}`}>
            <input
              type="checkbox"
              checked={filters.levels.includes(level)}
              onChange={() => toggleLevel(level)}
            />
            {level}
          </label>
        ))}
      </div>

      <label className="date-field">
        From
        <input type="datetime-local" value={filters.from} onChange={(e) => onChange({ from: e.target.value })} />
      </label>
      <label className="date-field">
        To
        <input type="datetime-local" value={filters.to} onChange={(e) => onChange({ to: e.target.value })} />
      </label>

      <select value={filters.order} onChange={(e) => onChange({ order: e.target.value })}>
        <option value="desc">Newest first</option>
        <option value="asc">Oldest first</option>
      </select>

      <button type="button" className="btn" onClick={onRefresh}>Refresh</button>
      <button type="button" className="btn btn-ghost" onClick={onReset}>Reset</button>
    </div>
  );
}
