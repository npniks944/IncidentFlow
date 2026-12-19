import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { fetchIncidents } from '../services/api';
import StatusBadge from './StatusBadge';
import SeverityBadge from './SeverityBadge';
import SlaTimer from './SlaTimer';
import LoadingSkeleton from './LoadingSkeleton';
import EmptyState from './EmptyState';
import ErrorState from './ErrorState';

const SEVERITIES = ['', 'Critical', 'High', 'Medium', 'Low'];
const STATUSES = ['', 'Open', 'Acknowledged', 'Investigating', 'Resolved'];

export default function IncidentTable({
  engineers = [],
  onSelectIncident,
  initialLimit = 10,
  compact = false,
  refreshKey = 0,
}) {
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: initialLimit,
    total: 0,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({
    search: '',
    severity: '',
    status: '',
    assignedEngineer: '',
    slaBreached: false,
    page: 1,
    limit: initialLimit,
  });
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput, page: 1 }
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadIncidents = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchIncidents(
          {
            ...filters,
            slaBreached: filters.slaBreached ? 'true' : '',
          },
          signal
        );
        setIncidents(data.items || []);
        setPagination(
          data.pagination || { page: 1, limit: initialLimit, total: 0, totalPages: 1 }
        );
      } catch (err) {
        if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
          setError(err.message || 'Failed to load incidents');
        }
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [filters, initialLimit]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadIncidents(controller.signal);
    return () => controller.abort();
  }, [loadIncidents, refreshKey]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {!compact && (
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ID, title, or service..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            <select
              value={filters.severity}
              onChange={(e) => updateFilter('severity', e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {SEVERITIES.map((s) => (
                <option key={s || 'all'} value={s}>
                  {s || 'All Severities'}
                </option>
              ))}
            </select>

            <select
              value={filters.status}
              onChange={(e) => updateFilter('status', e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {STATUSES.map((s) => (
                <option key={s || 'all'} value={s}>
                  {s || 'All Statuses'}
                </option>
              ))}
            </select>

            <select
              value={filters.assignedEngineer}
              onChange={(e) => updateFilter('assignedEngineer', e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Engineers</option>
              {engineers.map((eng) => (
                <option key={eng._id} value={eng._id}>
                  {eng.name}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 px-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.slaBreached}
                onChange={(e) => updateFilter('slaBreached', e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              SLA Breached
            </label>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSkeleton rows={compact ? 5 : 6} />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadIncidents()} />
      ) : incidents.length === 0 ? (
        <EmptyState
          title="No incidents found"
          description="Try adjusting your search or filter criteria."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Incident & Service</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 hidden md:table-cell">Assigned Engineer</th>
                <th className="py-3 px-4">SLA</th>
                <th className="py-3 px-4 hidden lg:table-cell">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {incidents.map((inc) => (
                <tr
                  key={inc._id || inc.incidentId}
                  onClick={() => onSelectIncident?.(inc)}
                  className="hover:bg-indigo-50/40 cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-indigo-600 whitespace-nowrap">
                    {inc.incidentId}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900 line-clamp-1">{inc.title}</div>
                    <div className="text-xs text-slate-500">{inc.affectedService}</div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <SeverityBadge severity={inc.severity} />
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <StatusBadge status={inc.status} />
                  </td>
                  <td className="py-3.5 px-4 hidden md:table-cell text-slate-700 whitespace-nowrap">
                    {inc.assignedEngineer?.name || (
                      <span className="text-slate-400">Unassigned</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <SlaTimer deadline={inc.slaDeadline} status={inc.status} />
                  </td>
                  <td className="py-3.5 px-4 hidden lg:table-cell text-xs text-slate-500 whitespace-nowrap">
                    {new Date(inc.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!compact && pagination.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-sm text-slate-600">
          <span>
            Page <strong className="text-slate-900">{pagination.page}</strong> of{' '}
            <strong className="text-slate-900">{pagination.totalPages}</strong> (
            {pagination.total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setFilters((p) => ({ ...p, page: p.page - 1 }))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setFilters((p) => ({ ...p, page: p.page + 1 }))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
