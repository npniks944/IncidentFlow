import { useState } from 'react';
import { createEngineer, updateEngineer } from '../services/api';

export default function EngineerDirectory({ engineers, onRefresh }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await createEngineer({ name, email, department, role, activeStatus: true });
      setName('');
      setEmail('');
      setDepartment('');
      setRole('');
      onRefresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (eng) => {
    try {
      await updateEngineer(eng._id, { activeStatus: !eng.activeStatus });
      onRefresh();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="engineers-layout">
      <div className="panel table-wrapper">
        <div className="panel-header">
          <h2>Engineering Roster</h2>
          <span className="muted">{engineers.length} members</span>
        </div>
        <table className="incident-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Role</th>
              <th>Active Incidents</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {engineers.map((eng) => (
              <tr key={eng._id}>
                <td>
                  <strong>{eng.name}</strong>
                </td>
                <td className="mono">{eng.email}</td>
                <td>{eng.department}</td>
                <td>{eng.role}</td>
                <td>{eng.activeIncidents ?? 0}</td>
                <td>
                  <button
                    type="button"
                    className={`status-pill clickable ${eng.activeStatus ? 'status-resolved' : 'status-closed'}`}
                    onClick={() => handleToggleActive(eng)}
                    title="Click to toggle active status"
                  >
                    {eng.activeStatus ? 'Active' : 'Inactive'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel form-panel">
        <h3>Add Engineer</h3>
        {error && <div className="alert-error">{error}</div>}
        <form className="modal-form" onSubmit={handleCreate}>
          <label>
            Name
            <input
              type="text"
              className="input"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Email
            <input
              type="email"
              className="input"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label>
            Department
            <input
              type="text"
              className="input"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </label>
          <label>
            Role
            <input
              type="text"
              className="input"
              required
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
          </label>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding...' : 'Add Engineer'}
          </button>
        </form>
      </div>
    </div>
  );
}
