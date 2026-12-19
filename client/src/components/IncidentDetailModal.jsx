import { useState } from 'react';
import { addIncidentNote, deleteIncident, fetchIncidentById, updateIncident } from '../services/api';

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const ALLOWED_NEXT_STATUS = {
  Open: ['Open', 'Acknowledged'],
  Acknowledged: ['Acknowledged', 'Investigating'],
  Investigating: ['Investigating', 'Resolved'],
  Resolved: ['Resolved'],
};

export default function IncidentDetailModal({
  incident,
  engineers,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [status, setStatus] = useState(incident.status);
  const [severity, setSeverity] = useState(incident.severity);
  const [assignedEngineer, setAssignedEngineer] = useState(
    incident.assignedEngineer?._id || ''
  );
  const [resolutionNotes, setResolutionNotes] = useState(incident.resolutionNotes || '');
  const [noteText, setNoteText] = useState('');
  const [performedBy, setPerformedBy] = useState('On-Call Engineer');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [hasConflict, setHasConflict] = useState(false);

  const handleReloadLatest = async () => {
    setSaving(true);
    setError('');
    try {
      const latest = await fetchIncidentById(incident.incidentId);
      setStatus(latest.status);
      setSeverity(latest.severity);
      setAssignedEngineer(latest.assignedEngineer?._id || '');
      setResolutionNotes(latest.resolutionNotes || '');
      setHasConflict(false);
      onUpdated(latest);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setHasConflict(false);
    try {
      const updated = await updateIncident(incident.incidentId, {
        status,
        severity,
        assignedEngineer: assignedEngineer || null,
        resolutionNotes,
        performedBy,
        versionNumber: incident.versionNumber,
      });
      onUpdated(updated);
    } catch (err) {
      if (err.status === 409) {
        setHasConflict(true);
      }
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSaving(true);
    setError('');
    try {
      const updated = await addIncidentNote(incident.incidentId, {
        description: noteText.trim(),
        performedBy,
      });
      setNoteText('');
      onUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setError('');
    try {
      await deleteIncident(incident.incidentId);
      onDeleted(incident.incidentId);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="mono muted">{incident.incidentId}</span>
            <h2>{incident.title}</h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && (
          <div className="alert-error" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <span>{error}</span>
            {hasConflict && (
              <button type="button" className="btn btn-secondary" onClick={handleReloadLatest} disabled={saving}>
                Reload Latest
              </button>
            )}
          </div>
        )}

        <div className="detail-grid">
          <div className="detail-main">
            <div className="detail-meta">
              <span>
                <strong>Service:</strong> {incident.affectedService}
              </span>
              <span>
                <strong>Version:</strong> v{incident.versionNumber}
              </span>
              <span>
                <strong>SLA Deadline:</strong>{' '}
                {new Date(incident.slaDeadline).toLocaleString()}
              </span>
              {incident.acknowledgedAt && (
                <span>
                  <strong>Acknowledged:</strong>{' '}
                  {new Date(incident.acknowledgedAt).toLocaleString()}
                </span>
              )}
              {incident.resolvedAt && (
                <span>
                  <strong>Resolved:</strong>{' '}
                  {new Date(incident.resolvedAt).toLocaleString()}
                </span>
              )}
            </div>

            <p className="detail-description">{incident.description}</p>

            <form className="detail-form" onSubmit={handleSaveChanges}>
              <div className="form-row">
                <label>
                  Status
                  <select
                    className="select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {(ALLOWED_NEXT_STATUS[incident.status] || [incident.status]).map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Severity
                  <select
                    className="select"
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                  >
                    {SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>
                        {sev}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Assigned Engineer
                  <select
                    className="select"
                    value={assignedEngineer}
                    onChange={(e) => setAssignedEngineer(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {engineers.map((eng) => (
                      <option key={eng._id} value={eng._id}>
                        {eng.name} ({eng.role})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                Resolution Notes
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Root cause summary, mitigation steps, or post-mortem notes..."
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                />
              </label>

              <div className="form-actions">
                <button type="button" className="btn btn-danger" onClick={handleDelete} disabled={saving}>
                  Delete Incident
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>

          <aside className="detail-timeline">
            <h3>Activity Timeline</h3>
            <ul className="timeline-list">
              {(incident.activityTimeline || []).map((entry, idx) => (
                <li key={idx} className="timeline-item">
                  <div className="timeline-head">
                    <span className="timeline-action">{entry.action}</span>
                    <span className="muted">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p>{entry.description}</p>
                  <span className="timeline-actor">by {entry.performedBy}</span>
                </li>
              ))}
            </ul>

            <form className="note-form" onSubmit={handleAddNote}>
              <input
                type="text"
                className="input"
                placeholder="Your name / role"
                value={performedBy}
                onChange={(e) => setPerformedBy(e.target.value)}
              />
              <textarea
                className="textarea"
                rows={2}
                placeholder="Add investigation update..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary" disabled={saving}>
                Add Timeline Note
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
