import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { createIncident } from '../services/api';

const SEVERITIES = [
  { value: 'Critical', label: 'Critical (30m SLA)' },
  { value: 'High', label: 'High (2h SLA)' },
  { value: 'Medium', label: 'Medium (8h SLA)' },
  { value: 'Low', label: 'Low (24h SLA)' },
];

const COMMON_SERVICES = [
  'payment-gateway',
  'auth-service',
  'orders-db',
  'api-gateway',
  'webhook-dispatcher',
  'notification-service',
  'k8s-ingress',
];

export default function IncidentForm({ engineers = [], onCreated, onCancel }) {
  const [title, setTitle] = useState('');
  const [affectedService, setAffectedService] = useState('');
  const [severity, setSeverity] = useState('High');
  const [assignedEngineer, setAssignedEngineer] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (!affectedService.trim()) {
      setError('Affected service is required.');
      return;
    }
    if (!description.trim()) {
      setError('Description is required.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createIncident({
        title: title.trim(),
        affectedService: affectedService.trim(),
        severity,
        assignedEngineer: assignedEngineer || null,
        description: description.trim(),
        performedBy: 'Web Dashboard',
      });
      setSuccessMsg(`Incident ${created.incidentId} created successfully.`);
      setTitle('');
      setAffectedService('');
      setDescription('');
      setAssignedEngineer('');
      onCreated?.(created);
    } catch (err) {
      setError(err.message || 'Failed to create incident');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
      {error && (
        <div className="flex items-center gap-2 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Incident Title *
        </label>
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Checkout payment gateway returning 502 errors"
          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Affected Service *
          </label>
          <input
            type="text"
            list="common-services"
            required
            value={affectedService}
            onChange={(e) => setAffectedService(e.target.value)}
            placeholder="e.g., payment-gateway"
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <datalist id="common-services">
            {COMMON_SERVICES.map((svc) => (
              <option key={svc} value={svc} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Severity *
          </label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {SEVERITIES.map((sev) => (
              <option key={sev.value} value={sev.value}>
                {sev.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Assign Engineer (Optional)
        </label>
        <select
          value={assignedEngineer}
          onChange={(e) => setAssignedEngineer(e.target.value)}
          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Unassigned</option>
          {engineers
            .filter((eng) => eng.activeStatus)
            .map((eng) => (
              <option key={eng._id} value={eng._id}>
                {eng.name} — {eng.department}
              </option>
            ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1.5">
          Description *
        </label>
        <textarea
          rows={4}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe customer impact, symptoms, and observed error rates..."
          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Submitting...' : 'Create Incident'}
        </button>
      </div>
    </form>
  );
}
