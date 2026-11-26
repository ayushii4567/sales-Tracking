import React from 'react';

export default function Badge({ status, variant, className = '' }) {
  let styleClass = 'bg-slate-100 text-slate-700 border-slate-200/80';
  let dotColor = 'bg-slate-400';

  const normalized = (status || '').toLowerCase();

  if (variant === 'success' || normalized === 'active' || normalized === 'completed') {
    styleClass = 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    dotColor = 'bg-emerald-500';
  } else if (variant === 'warning' || normalized === 'in progress' || normalized === 'pending' || normalized === 'visit running') {
    styleClass = 'bg-amber-50 text-amber-700 border-amber-200/80';
    dotColor = 'bg-amber-500';
  } else if (variant === 'danger' || normalized === 'inactive' || normalized === 'cancelled') {
    styleClass = 'bg-rose-50 text-rose-700 border-rose-200/80';
    dotColor = 'bg-rose-500';
  } else if (variant === 'info' || normalized === 'admin') {
    styleClass = 'bg-blue-50 text-blue-700 border-blue-200/80';
    dotColor = 'bg-blue-600';
  } else if (normalized === 'sales rep' || normalized === 'sales_rep') {
    styleClass = 'bg-slate-100 text-slate-800 border-slate-200';
    dotColor = 'bg-slate-600';
  } else if (variant === 'gps' || normalized === 'browser gps' || normalized === 'genuine') {
    styleClass = 'bg-teal-50 text-teal-700 border-teal-200/80';
    dotColor = 'bg-teal-600';
  } else if (variant === 'demo' || normalized === 'simulated' || normalized === 'test gps' || normalized === 'test location') {
    styleClass = 'bg-indigo-50 text-indigo-700 border-indigo-200/80';
    dotColor = 'bg-indigo-500';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border tracking-tight ${styleClass} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shrink-0`} />
      {status}
    </span>
  );
}
