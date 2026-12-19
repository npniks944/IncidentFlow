import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

const formatDuration = (absMs) => {
  const totalMin = Math.round(absMs / 60000);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
};

export default function SlaTimer({ deadline, status }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (status === 'Resolved') return undefined;
    const interval = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [status]);

  if (!deadline) {
    return <span className="text-xs text-slate-400">—</span>;
  }

  if (status === 'Resolved') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Met / Closed
      </span>
    );
  }

  const diffMs = new Date(deadline).getTime() - now;
  const breached = diffMs < 0;

  if (breached) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
        <AlertTriangle className="w-3.5 h-3.5" />
        Breached {formatDuration(Math.abs(diffMs))} ago
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
      <Clock className="w-3.5 h-3.5 text-indigo-500" />
      {formatDuration(diffMs)} left
    </span>
  );
}
