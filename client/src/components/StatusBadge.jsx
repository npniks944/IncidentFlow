const STATUS_STYLES = {
  Open: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Acknowledged: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Investigating: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
}
