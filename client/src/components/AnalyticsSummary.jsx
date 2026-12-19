const SEVERITY_ORDER = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];

export default function AnalyticsSummary({ analytics }) {
  if (!analytics) {
    return null;
  }

  const total = analytics.totalIncidents || 0;

  return (
    <section className="analytics-section">
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Incidents</span>
          <strong className="kpi-value">{analytics.totalIncidents}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active / Open</span>
          <strong className="kpi-value kpi-warn">{analytics.openIncidents}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">SLA Breached (Active)</span>
          <strong className={`kpi-value ${analytics.slaBreachedActive > 0 ? 'kpi-danger' : 'kpi-ok'}`}>
            {analytics.slaBreachedActive}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">SLA Compliance</span>
          <strong className="kpi-value kpi-ok">{analytics.slaComplianceRate}%</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">MTTA (Avg)</span>
          <strong className="kpi-value">{analytics.mttaMinutes}m</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">MTTR (Avg)</span>
          <strong className="kpi-value">{analytics.mttrMinutes}m</strong>
        </div>
      </div>

      <div className="severity-strip">
        <span className="strip-label">Severity Breakdown</span>
        <div className="severity-pills">
          {SEVERITY_ORDER.map((sev) => {
            const count = analytics.bySeverity?.[sev] ?? 0;
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div key={sev} className={`severity-stat sev-${sev.toLowerCase()}`}>
                <span className="sev-badge">{sev}</span>
                <span className="sev-count">
                  {count} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
