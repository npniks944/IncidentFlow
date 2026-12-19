import IncidentTable from '../components/IncidentTable';

export default function IncidentsPage({ engineers, onSelectIncident, refreshKey }) {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Incident Management</h2>
        <p className="text-sm text-slate-500">
          Search, filter, and triage operational incidents across services.
        </p>
      </div>
      <IncidentTable
        engineers={engineers}
        onSelectIncident={onSelectIncident}
        initialLimit={10}
        refreshKey={refreshKey}
      />
    </div>
  );
}
