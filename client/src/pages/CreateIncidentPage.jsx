import IncidentForm from '../components/IncidentForm';

export default function CreateIncidentPage({ engineers, onCreated, onCancel }) {
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Report New Incident</h2>
        <p className="text-sm text-slate-500">
          Log a service disruption with severity-based SLA tracking.
        </p>
      </div>
      <IncidentForm engineers={engineers} onCreated={onCreated} onCancel={onCancel} />
    </div>
  );
}
