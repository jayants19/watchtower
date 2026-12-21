export default function RuleList({ rules, onToggle, onDelete }) {
  if (rules.length === 0) {
    return <div className="state">No rules yet. Create one to start getting alerts.</div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Service</th>
            <th>Condition</th>
            <th>Cooldown</th>
            <th>Enabled</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r._id} className={r.enabled ? '' : 'muted-row'}>
              <td>{r.name}</td>
              <td>{r.service === '*' ? 'All' : r.service}</td>
              <td>
                {r.threshold}+ {r.levels.join('/')} in {r.windowMinutes} min
              </td>
              <td>{r.cooldownMinutes} min</td>
              <td>
                <input type="checkbox" checked={r.enabled} onChange={() => onToggle(r)} />
              </td>
              <td>
                <button className="btn btn-ghost" onClick={() => onDelete(r)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}