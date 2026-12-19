import { Clock } from 'lucide-react';

export default function ActivityTimeline({ entries = [] }) {
  if (!entries || entries.length === 0) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative border-l border-slate-200 ml-2.5 space-y-4">
      {entries.map((entry, idx) => (
        <li key={idx} className="ml-5">
          <span className="absolute -left-1.5 mt-1.5 w-3 h-3 rounded-full bg-indigo-600 ring-4 ring-white" />
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-indigo-700">
                {entry.action}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="w-3 h-3" />
                {new Date(entry.timestamp).toLocaleString()}
              </span>
            </div>
            <p className="text-sm text-slate-800">{entry.description}</p>
            <p className="text-xs text-slate-500 mt-1">by {entry.performedBy}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
