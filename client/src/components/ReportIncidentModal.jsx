import { useState } from 'react';
import { createIncident } from '../services/api';

const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];

export default function ReportIncidentModal({ engineers, onClose, onCreated }) {
  const [title, setTitle] = useState('');
  const [affectedService, setAffectedService] = useState('');
  const [severity, setSeverity] = useState('High');
  const [assignedEngineer, setAssignedEngineer] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const created = await createIncident({
        title,
        affectedService,
        severity,
        assignedEngineer: assignedEngineer || null,
        description,
        performedBy: 'Web Dashboard',
      });
      onCreated(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Report New Incident</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form className="modal-form" onSubmit={handleSubmit}>
          <label>
            Title
            <input
              type="text"
              className="input"
              required
              placeholder="e.g., Payment gateway returning 502 errors"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="form-row">
            <label>
              Affected Service
              <input
                type="text"
                className="input"
                required
                placeholder="e.g., payment-gateway"
                value={affectedService}
                onChange={(e) => setAffectedService(e.target.value)}
              />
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
          </div>

          <label>
            Assign Engineer (Optional)
            <select
              className="select"
              value={assignedEngineer}
              onChange={(e) => setAssignedEngineer(e.target.value)}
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
          </label>

          <label>
            Description
            <textarea
              className="textarea"
              rows={4}
              required
              placeholder="Describe impact, symptoms, and observed errors..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
