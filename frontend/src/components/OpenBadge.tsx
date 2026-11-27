import React from 'react';
import { RealtimeScheduleStatus } from '../lib/types';
import { Clock, ShieldAlert } from 'lucide-react';

export function OpenBadge({ status }: { status: RealtimeScheduleStatus }) {
  if (status.badgeVariant === 'duty') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 border border-indigo-300 animate-pulse">
        <ShieldAlert className="w-3.5 h-3.5 text-indigo-600" />
        De garde (Urgences)
      </span>
    );
  }

  if (status.badgeVariant === 'closing_soon') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300">
        <Clock className="w-3.5 h-3.5 text-amber-600" />
        {status.statusText}
      </span>
    );
  }

  if (status.isOpen) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-900 border border-emerald-300">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping mr-0.5" />
        {status.statusText}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-300">
      <Clock className="w-3.5 h-3.5 text-slate-400" />
      {status.statusText}
    </span>
  );
}
