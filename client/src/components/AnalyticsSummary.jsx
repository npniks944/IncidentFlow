const SEVERITY_ORDER = ['Critical', 'High', 'Medium', 'Low'];

export default function AnalyticsSummary({ analytics, trends = [] }) {
  if (!analytics) {
    return null;
  }

  const total = analytics.totalIncidents || 0;
  const maxTrend = Math.max(1, ...trends.map((t) => t.created || 0));

  return (
    <section className="analytics-section">
      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Total Incidents</span>
          <strong className="kpi-value">{analytics.totalIncidents}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Active Incidents</span>
          <strong className="kpi-value kpi-warn">
            {analytics.activeIncidents ?? analytics.openIncidents}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Critical Incidents</span>
          <strong className="kpi-value kpi-danger">{analytics.criticalIncidents ?? 0}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">SLA Breaches</span>
          <strong
            className={`kpi-value ${(analytics.slaBreaches ?? 0) > 0 ? 'kpi-danger' : 'kpi-ok'}`}
          >
            {analytics.slaBreaches ?? analytics.slaBreachedActive ?? 0}
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Resolution %</span>
          <strong className="kpi-value kpi-ok">
            {analytics.resolutionPercentage ?? 0}%
          </strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">MTTR (Avg)</span>
          <strong className="kpi-value">{analytics.mttrMinutes}m</strong>
        </div>
      </div>

      <div className="severity-strip">
        <span className="strip-label">Severity Distribution</span>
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

      {trends.length > 0 && (
        <div className="panel trends-panel">
          <div className="trends-header">
            <span className="strip-label">Daily Incident Trends (Last {trends.length} Days)</span>
            <span className="muted">Created vs Resolved</span>
          </div>
          <div className="trends-bars">
            {trends.map((day) => {
              const heightPct = Math.round((day.created / maxTrend) * 100);
              return (
                <div
                  key={day.date}
                  className="trend-col"
                  title={`${day.date}: ${day.created} created, ${day.resolved} resolved, ${day.breached} breached`}
                >
                  <div className="trend-bar-track">
                    <div
                      className="trend-bar-fill"
                      style={{ height: `${Math.max(day.created > 0 ? 12 : 2, heightPct)}%` }}
                    />
                  </div>
                  <span className="trend-date">{day.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
