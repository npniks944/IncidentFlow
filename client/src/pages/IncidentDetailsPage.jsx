import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, RefreshCw, Trash2 } from 'lucide-react';
import {
  addIncidentNote,
  assignIncidentEngineer,
  deleteIncident,
  fetchIncidentById,
  updateIncidentStatus,
} from '../services/api';
import StatusBadge from '../components/StatusBadge';
import SeverityBadge from '../components/SeverityBadge';
import SlaTimer from '../components/SlaTimer';
import ActivityTimeline from '../components/ActivityTimeline';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';

const NEXT_STATUS = {
  Open: 'Acknowledged',
  Acknowledged: 'Investigating',
  Investigating: 'Resolved',
  Resolved: null,
};

export default function IncidentDetailsPage({
  incidentId,
  engineers = [],
  onBack,
  onMutated,
}) {
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [hasConflict, setHasConflict] = useState(false);
  const [saving, setSaving] = useState(false);

  const [selectedEngineer, setSelectedEngineer] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [noteText, setNoteText] = useState('');
  const [performedBy, setPerformedBy] = useState('On-Call Engineer');

  const loadIncident = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    setActionError('');
    setHasConflict(false);
    try {
      const data = await fetchIncidentById(incidentId, signal);
      setIncident(data);
      setSelectedEngineer(data.assignedEngineer?._id || '');
      setResolutionNotes(data.resolutionNotes || '');
    } catch (err) {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        setError(err.message || 'Failed to load incident details');
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    const controller = new AbortController();
    loadIncident(controller.signal);
    return () => controller.abort();
  }, [loadIncident]);

  const handleActionError = (err) => {
    if (err.status === 409) setHasConflict(true);
    setActionError(err.message || 'Action failed');
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    setSaving(true);
    setActionError('');
    setHasConflict(false);
    try {
      const updated = await assignIncidentEngineer(incident.incidentId, {
        assignedEngineer: selectedEngineer || null,
        performedBy,
        versionNumber: incident.versionNumber,
      });
      setIncident(updated);
      onMutated?.();
    } catch (err) {
      handleActionError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleTransition = async (targetStatus) => {
    setSaving(true);
    setActionError('');
    setHasConflict(false);
    try {
      const updated = await updateIncidentStatus(incident.incidentId, {
        status: targetStatus,
        ...(targetStatus === 'Resolved' ? { resolutionNotes } : {}),
        performedBy,
        versionNumber: incident.versionNumber,
      });
      setIncident(updated);
      onMutated?.();
    } catch (err) {
      handleActionError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSaving(true);
    setActionError('');
    try {
      const updated = await addIncidentNote(incident.incidentId, {
        description: noteText.trim(),
        performedBy,
      });
      setIncident(updated);
      setNoteText('');
      onMutated?.();
    } catch (err) {
      handleActionError(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteIncident(incident.incidentId);
      onMutated?.();
      onBack();
    } catch (err) {
      handleActionError(err);
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error || !incident) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <ErrorState message={error || 'Incident not found'} onRetry={() => loadIncident()} />
      </div>
    );
  }

  const nextStatus = NEXT_STATUS[incident.status];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Incidents
        </button>

        <button
          type="button"
          onClick={handleDelete}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete Incident
        </button>
      </div>

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-sm text-red-700">
          <span>{actionError}</span>
          {hasConflict && (
            <button
              type="button"
              onClick={() => loadIncident()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-red-300 text-red-700 font-medium hover:bg-red-50"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reload Latest
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">
                {incident.incidentId}
              </span>
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
              <span className="text-xs text-slate-400 ml-auto">v{incident.versionNumber}</span>
            </div>

            <h2 className="text-xl font-bold text-slate-900">{incident.title}</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line">{incident.description}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-500 block">Affected Service</span>
                <strong className="text-slate-900">{incident.affectedService}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">SLA Status</span>
                <SlaTimer deadline={incident.slaDeadline} status={incident.status} />
              </div>
              <div>
                <span className="text-slate-500 block">Created</span>
                <span className="text-slate-700">{new Date(incident.createdAt).toLocaleString()}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Resolved</span>
                <span className="text-slate-700">
                  {incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : '—'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
            <h3 className="text-sm font-semibold text-slate-900">Workflow & Assignment</h3>

            <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Assigned Engineer
                </label>
                <select
                  value={selectedEngineer}
                  onChange={(e) => setSelectedEngineer(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Unassigned</option>
                  {engineers.map((eng) => (
                    <option key={eng._id} value={eng._id}>
                      {eng.name} ({eng.role})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg disabled:opacity-50"
              >
                Update Assignment
              </button>
            </form>

            {nextStatus ? (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                {nextStatus === 'Resolved' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Resolution Notes (Required to Resolve)
                    </label>
                    <textarea
                      rows={3}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Summarize root cause and mitigation steps..."
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Next lifecycle step: <strong>{nextStatus}</strong>
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleTransition(nextStatus)}
                    className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                  >
                    Move to {nextStatus}
                  </button>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs font-medium text-emerald-700">
                  Resolution Notes: {incident.resolutionNotes || '—'}
                </p>
              </div>
            )}
          </div>
        </div>

        <aside className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-5">
          <h3 className="text-sm font-semibold text-slate-900">Activity Timeline</h3>

          <form onSubmit={handleAddNote} className="space-y-2.5">
            <input
              type="text"
              value={performedBy}
              onChange={(e) => setPerformedBy(e.target.value)}
              placeholder="Your name"
              className="w-full px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <textarea
              rows={2}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add investigation note..."
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={saving || !noteText.trim()}
              className="w-full py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg disabled:opacity-50"
            >
              Add Investigation Note
            </button>
          </form>

          <div className="max-h-[420px] overflow-y-auto pr-1">
            <ActivityTimeline entries={incident.activityTimeline} />
          </div>
        </aside>
      </div>
    </div>
  );
}
