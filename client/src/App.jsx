import { useCallback, useEffect, useState } from 'react';
import {
  checkHealth,
  fetchAnalytics,
  fetchAnalyticsTrends,
  fetchEngineers,
  fetchIncidents,
} from './services/api';
import AnalyticsSummary from './components/AnalyticsSummary';
import IncidentFilters from './components/IncidentFilters';
import IncidentTable from './components/IncidentTable';
import IncidentDetailModal from './components/IncidentDetailModal';
import ReportIncidentModal from './components/ReportIncidentModal';
import EngineerDirectory from './components/EngineerDirectory';

export default function App() {
  const [activeTab, setActiveTab] = useState('incidents');
  const [health, setHealth] = useState(null);
  const [backendError, setBackendError] = useState('');

  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [analytics, setAnalytics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    search: '',
    severity: '',
    status: '',
    slaBreached: '',
    page: 1,
    limit: 15,
  });

  const [selectedIncident, setSelectedIncident] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setBackendError('');
    try {
      const [healthRes, incidentsRes, analyticsRes, trendsRes, engineersRes] = await Promise.all([
        checkHealth(),
        fetchIncidents(filters),
        fetchAnalytics(),
        fetchAnalyticsTrends(14),
        fetchEngineers(),
      ]);
      setHealth(healthRes);
      setIncidents(incidentsRes.items || []);
      setPagination(incidentsRes.pagination || { page: 1, totalPages: 1, total: 0 });
      setAnalytics(analyticsRes);
      setTrends(trendsRes || []);
      setEngineers(engineersRes || []);
    } catch (err) {
      setBackendError(err.message || 'Unable to connect to IncidentFlow API');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleIncidentCreated = () => {
    setShowReportModal(false);
    loadData();
  };

  const handleIncidentUpdated = (updated) => {
    setSelectedIncident(updated);
    loadData();
  };

  const handleIncidentDeleted = () => {
    setSelectedIncident(null);
    loadData();
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <span className="brand-dot" />
            <div>
              <h1>IncidentFlow</h1>
              <span className="brand-sub">Operational Incident Management</span>
            </div>
          </div>

          <nav className="nav-tabs">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'incidents' ? 'active' : ''}`}
              onClick={() => setActiveTab('incidents')}
            >
              Incidents & Analytics
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === 'engineers' ? 'active' : ''}`}
              onClick={() => setActiveTab('engineers')}
            >
              Engineers ({engineers.length})
            </button>
          </nav>

          <div className="health-badge">
            {health ? (
              <span className="health-ok">
                API: {health.status} · DB: {health.database}
              </span>
            ) : (
              <span className="health-offline">API Offline</span>
            )}
          </div>
        </div>
      </header>

      <main className="main-content">
        {backendError && (
          <div className="alert-error">
            <strong>Connection issue:</strong> {backendError}. Ensure the Express server and MongoDB are running.
          </div>
        )}

        {activeTab === 'incidents' ? (
          <>
            <AnalyticsSummary analytics={analytics} trends={trends} />
            <IncidentFilters
              filters={filters}
              onChange={setFilters}
              onOpenReport={() => setShowReportModal(true)}
            />
            <IncidentTable
              incidents={incidents}
              loading={loading}
              onSelectIncident={setSelectedIncident}
            />
            {pagination.totalPages > 1 && (
              <div className="pagination-bar">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters({ ...filters, page: pagination.page - 1 })}
                >
                  Previous
                </button>
                <span className="muted">
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters({ ...filters, page: pagination.page + 1 })}
                >
                  Next
                </button>
              </div>
            )}
          </>
        ) : (
          <EngineerDirectory engineers={engineers} onRefresh={loadData} />
        )}
      </main>

      {showReportModal && (
        <ReportIncidentModal
          engineers={engineers}
          onClose={() => setShowReportModal(false)}
          onCreated={handleIncidentCreated}
        />
      )}

      {selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          engineers={engineers}
          onClose={() => setSelectedIncident(null)}
          onUpdated={handleIncidentUpdated}
          onDeleted={handleIncidentDeleted}
        />
      )}
    </div>
  );
}
