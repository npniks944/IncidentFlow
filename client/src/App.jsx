import { useCallback, useEffect, useState } from 'react';
import {
  checkHealth,
  fetchAnalytics,
  fetchAnalyticsTrends,
  fetchEngineers,
} from './services/api';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import EngineerDirectory from './components/EngineerDirectory';
import DashboardPage from './pages/DashboardPage';
import IncidentsPage from './pages/IncidentsPage';
import CreateIncidentPage from './pages/CreateIncidentPage';
import IncidentDetailsPage from './pages/IncidentDetailsPage';

const PAGE_TITLES = {
  dashboard: { title: 'Dashboard', subtitle: 'Operational metrics & SLA health' },
  incidents: { title: 'Incident Management', subtitle: 'Active and resolved incident queue' },
  create: { title: 'Report Incident', subtitle: 'Create a new operational incident' },
  details: { title: 'Incident Details', subtitle: 'Triage, assignment, and activity history' },
  engineers: { title: 'Engineering Roster', subtitle: 'On-call engineers and workload' },
};

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [health, setHealth] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [trends, setTrends] = useState([]);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGlobalData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [healthRes, analyticsRes, trendsRes, engineersRes] = await Promise.all([
        checkHealth(),
        fetchAnalytics(),
        fetchAnalyticsTrends(14),
        fetchEngineers(),
      ]);
      setHealth(healthRes);
      setAnalytics(analyticsRes);
      setTrends(trendsRes || []);
      setEngineers(engineersRes || []);
    } catch (err) {
      setError(err.message || 'Unable to connect to IncidentFlow API');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGlobalData();
  }, [loadGlobalData, refreshKey]);

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleSelectIncident = (inc) => {
    setSelectedIncidentId(inc.incidentId || inc._id);
    setActivePage('details');
  };

  const handleIncidentCreated = (created) => {
    triggerRefresh();
    setSelectedIncidentId(created.incidentId);
    setActivePage('details');
  };

  const headerInfo = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage === 'details' ? 'incidents' : activePage}
        onNavigate={(page) => setActivePage(page)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          title={headerInfo.title}
          subtitle={headerInfo.subtitle}
          health={health}
          onOpenMobile={() => setMobileOpen(true)}
          onCreateIncident={() => setActivePage('create')}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
          {activePage === 'dashboard' && (
            <DashboardPage
              analytics={analytics}
              trends={trends}
              engineers={engineers}
              loading={loading}
              error={error}
              onRetry={loadGlobalData}
              onCreateIncident={() => setActivePage('create')}
              onSelectIncident={handleSelectIncident}
              refreshKey={refreshKey}
            />
          )}

          {activePage === 'incidents' && (
            <IncidentsPage
              engineers={engineers}
              onSelectIncident={handleSelectIncident}
              refreshKey={refreshKey}
            />
          )}

          {activePage === 'create' && (
            <CreateIncidentPage
              engineers={engineers}
              onCreated={handleIncidentCreated}
              onCancel={() => setActivePage('incidents')}
            />
          )}

          {activePage === 'details' && selectedIncidentId && (
            <IncidentDetailsPage
              incidentId={selectedIncidentId}
              engineers={engineers}
              onBack={() => setActivePage('incidents')}
              onMutated={triggerRefresh}
            />
          )}

          {activePage === 'engineers' && (
            <EngineerDirectory engineers={engineers} onRefresh={triggerRefresh} />
          )}
        </main>
      </div>
    </div>
  );
}
