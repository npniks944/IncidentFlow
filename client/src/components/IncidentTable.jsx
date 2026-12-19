const RESOLVED_STATUSES = new Set(['Resolved', 'Closed']);

const formatSlaStatus = (slaDeadline, status) => {
  if (!slaDeadline) return { label: '—', breached: false };
  if (RESOLVED_STATUSES.has(status)) {
    return { label: 'Completed', breached: false };
  }

  const diffMs = new Date(slaDeadline).getTime() - Date.now();
  const absMin = Math.round(Math.abs(diffMs) / 60000);

  if (diffMs < 0) {
    const hrs = Math.floor(absMin / 60);
    const mins = absMin % 60;
    return {
      label: hrs > 0 ? `Breached ${hrs}h ${mins}m ago` : `Breached ${mins}m ago`,
      breached: true,
    };
  }

  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;
  return {
    label: hrs > 0 ? `${hrs}h ${mins}m left` : `${mins}m left`,
    breached: false,
  };
};

export default function IncidentTable({ incidents, loading, onSelectIncident }) {
  if (loading) {
    return <div className="panel empty-state">Loading incidents...</div>;
  }

  if (!incidents || incidents.length === 0) {
    return <div className="panel empty-state">No incidents match the current filters.</div>;
  }

  return (
    <div className="panel table-wrapper">
      <table className="incident-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Title & Service</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Assigned Engineer</th>
            <th>SLA Deadline</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {incidents.map((inc) => {
            const sla = formatSlaStatus(inc.slaDeadline, inc.status);
            return (
              <tr
                key={inc._id || inc.incidentId}
                className="incident-row"
                onClick={() => onSelectIncident(inc)}
              >
                <td className="mono">{inc.incidentId}</td>
                <td>
                  <div className="inc-title">{inc.title}</div>
                  <div className="inc-service">{inc.affectedService}</div>
                </td>
                <td>
                  <span className={`badge badge-${inc.severity.toLowerCase()}`}>
                    {inc.severity}
                  </span>
                </td>
                <td>
                  <span className={`status-pill status-${inc.status.toLowerCase()}`}>
                    {inc.status}
                  </span>
                </td>
                <td>
                  {inc.assignedEngineer ? (
                    <span>{inc.assignedEngineer.name}</span>
                  ) : (
                    <span className="muted">Unassigned</span>
                  )}
                </td>
                <td>
                  <span className={sla.breached ? 'sla-breached' : 'sla-ok'}>{sla.label}</span>
                </td>
                <td className="muted">{new Date(inc.createdAt).toLocaleString()}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
