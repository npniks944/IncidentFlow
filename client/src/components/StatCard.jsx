export default function StatCard({ label, value, subtext, icon: Icon, tone = 'default' }) {
  const toneClasses = {
    default: 'text-slate-900',
    indigo: 'text-indigo-600',
    danger: 'text-red-600',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-start justify-between">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <p className={`text-2xl font-bold mt-1.5 ${toneClasses[tone] || toneClasses.default}`}>
          {value}
        </p>
        {subtext && <p className="text-xs text-slate-500 mt-1">{subtext}</p>}
      </div>
      {Icon && (
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-slate-600">
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
