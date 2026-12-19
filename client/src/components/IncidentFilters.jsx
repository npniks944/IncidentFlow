const SEVERITIES = ['', 'SEV1', 'SEV2', 'SEV3', 'SEV4'];
const STATUSES = [
  '',
  'Open',
  'Acknowledged',
  'Investigating',
  'Identified',
  'Monitoring',
  'Resolved',
  'Closed',
];

export default function IncidentFilters({ filters, onChange, onOpenReport }) {
  return (
    <div className="filters-bar">
      <div className="filters-inputs">
        <input
          type="search"
          className="input"
          placeholder="Search ID, title, or service..."
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value, page: 1 })}
        />

        <select
          className="select"
          value={filters.severity}
          onChange={(e) => onChange({ ...filters, severity: e.target.value, page: 1 })}
        >
          {SEVERITIES.map((sev) => (
            <option key={sev || 'all'} value={sev}>
              {sev ? `Severity: ${sev}` : 'All Severities'}
            </option>
          ))}
        </select>

        <select
          className="select"
          value={filters.status}
          onChange={(e) => onChange({ ...filters, status: e.target.value, page: 1 })}
        >
          {STATUSES.map((st) => (
            <option key={st || 'all'} value={st}>
              {st ? `Status: ${st}` : 'All Statuses'}
            </option>
          ))}
        </select>

        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={filters.slaBreached === 'true'}
            onChange={(e) =>
              onChange({
                ...filters,
                slaBreached: e.target.checked ? 'true' : '',
                page: 1,
              })
            }
          />
          SLA Breached Only
        </label>
      </div>

      <button type="button" className="btn btn-primary" onClick={onOpenReport}>
        + Report Incident
      </button>
    </div>
  );
}
