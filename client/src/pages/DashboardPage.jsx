import { AlertTriangle, CheckCircle2, Flame, Layers, Plus } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../components/StatCard';
import IncidentTable from '../components/IncidentTable';
import LoadingSkeleton from '../components/LoadingSkeleton';
import ErrorState from '../components/ErrorState';

const SEVERITY_COLORS = {
  Critical: '#dc2626',
  High: '#ea580c',
  Medium: '#d97706',
  Low: '#2563eb',
};

export default function DashboardPage({
  analytics,
  trends = [],
  engineers = [],
  loading,
  error,
  onRetry,
  onCreateIncident,
  onSelectIncident,
  refreshKey,
}) {
  if (loading && !analytics) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error && !analytics) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <ErrorState message={error} onRetry={onRetry} />
      </div>
    );
  }

  const severityData = ['Critical', 'High', 'Medium', 'Low'].map((sev) => ({
    name: sev,
    count: analytics?.bySeverity?.[sev] ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Operational Overview</h2>
          <p className="text-sm text-slate-500">
            Real-time incident volume, SLA compliance, and resolution velocity.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateIncident}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Incident
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Incidents"
          value={analytics?.totalIncidents ?? 0}
          subtext={`${analytics?.activeIncidents ?? 0} currently active`}
          icon={Layers}
          tone="indigo"
        />
        <StatCard
          label="Critical Incidents"
          value={analytics?.criticalIncidents ?? 0}
          subtext="30-minute SLA target"
          icon={Flame}
          tone={(analytics?.criticalIncidents ?? 0) > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="SLA Breaches"
          value={analytics?.slaBreaches ?? 0}
          subtext={`${analytics?.slaComplianceRate ?? 100}% SLA compliance`}
          icon={AlertTriangle}
          tone={(analytics?.slaBreaches ?? 0) > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="Resolution Rate"
          value={`${analytics?.resolutionPercentage ?? 0}%`}
          subtext={`Avg MTTR: ${analytics?.mttrMinutes ?? 0}m`}
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Incident Trends (14 Days)</h3>
            <p className="text-xs text-slate-500">Daily created vs resolved incidents</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => v.slice(5)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#4f46e5"
                  fill="#e0e7ff"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10b981"
                  fill="#d1fae5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900">Severity Distribution</h3>
            <p className="text-xs text-slate-500">Breakdown across severity tiers</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Incidents" radius={[6, 6, 0, 0]}>
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#4f46e5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Recent Incidents</h3>
          <span className="text-xs text-slate-500">Click any row to inspect & manage</span>
        </div>
        <IncidentTable
          engineers={engineers}
          onSelectIncident={onSelectIncident}
          initialLimit={5}
          compact
          refreshKey={refreshKey}
        />
      </div>
    </div>
  );
}
