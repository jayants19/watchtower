import { useState } from 'react';
import { LOG_LEVELS } from '../utils/constants';

const INITIAL = {
  name: '',
  service: '*',
  levels: ['ERROR', 'FATAL'],
  threshold: 5,
  windowMinutes: 5,
  cooldownMinutes: 10,
};

export default function RuleForm({ services, onCreate }) {
  const [form, setForm] = useState(INITIAL);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const toggleLevel = (level) => {
    const levels = form.levels.includes(level)
      ? form.levels.filter((l) => l !== level)
      : [...form.levels, level];
    update({ levels });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Name is required');
    if (form.levels.length === 0) return setError('Pick at least one level');

    setSaving(true);
    setError('');
    try {
      await onCreate({
        name: form.name.trim(),
        service: form.service,
        levels: form.levels,
        threshold: Number(form.threshold),
        windowMinutes: Number(form.windowMinutes),
        cooldownMinutes: Number(form.cooldownMinutes),
      });
      setForm(INITIAL);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="rule-form" onSubmit={handleSubmit}>
      <h3>Create alert rule</h3>

      <label>
        Name
        <input
          type="text"
          placeholder="e.g. Payment errors spike"
          value={form.name}
          maxLength={100}
          onChange={(e) => update({ name: e.target.value })}
        />
      </label>

      <label>
        Service
        <select value={form.service} onChange={(e) => update({ service: e.target.value })}>
          <option value="*">All services (checked separately)</option>
          {services.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </label>

      <div>
        <div className="field-label">Levels to count</div>
        <div className="levels">
          {LOG_LEVELS.map((level) => (
            <label key={level} className={`level-chip ${form.levels.includes(level) ? 'active' : ''}`}>
              <input type="checkbox" checked={form.levels.includes(level)} onChange={() => toggleLevel(level)} />
              {level}
            </label>
          ))}
        </div>
      </div>

      <div className="rule-numbers">
        <label>
          Threshold (logs)
          <input type="number" min="1" max="10000" value={form.threshold} onChange={(e) => update({ threshold: e.target.value })} />
        </label>
        <label>
          Window (minutes)
          <input type="number" min="1" max="1440" value={form.windowMinutes} onChange={(e) => update({ windowMinutes: e.target.value })} />
        </label>
        <label>
          Cooldown (minutes)
          <input type="number" min="0" max="1440" value={form.cooldownMinutes} onChange={(e) => update({ cooldownMinutes: e.target.value })} />
        </label>
      </div>

      {error && <div className="form-error">{error}</div>}

      <button className="btn" type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Create rule'}
      </button>
    </form>
  );
}