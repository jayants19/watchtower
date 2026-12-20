export default function ServiceTable({ services }) {
  return (
    <div className="panel">
      <h3>Services (most errors first)</h3>
      {services.length === 0 ? (
        <div className="state">No services reported in this window.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Service</th>
              <th>Total</th>
              <th>Errors</th>
              <th>Error rate</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr key={s.service}>
                <td>{s.service}</td>
                <td>{s.total}</td>
                <td>{s.errors}</td>
                <td>{((s.errors / s.total) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}