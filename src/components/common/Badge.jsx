import React from 'react';

export default function Badge({ status, variant, className = '' }) {
  let styleClass = 'bg-slate-100 text-slate-700 border-slate-200';
  let dotColor = 'bg-slate-400';

  const normalized = (status || '').toLowerCase();

  if (variant === 'success' || normalized === 'active' || normalized === 'completed' || normalized === 'ready to start') {
    styleClass = 'bg-emerald-50 text-emerald-700 border-emerald-200/90';
    dotColor = 'bg-emerald-600';
  } else if (
    variant === 'warning' ||
    normalized === 'in progress' ||
    normalized === 'pending' ||
    normalized === 'visit running'
  ) {
    styleClass = 'bg-amber-50 text-amber-800 border-amber-200/90';
    dotColor = 'bg-amber-500';
  } else if (variant === 'danger' || normalized === 'inactive' || normalized === 'cancelled') {
    styleClass = 'bg-rose-50 text-rose-700 border-rose-200/90';
    dotColor = 'bg-rose-600';
  } else if (variant === 'info' || normalized === 'admin') {
    styleClass = 'bg-blue-50 text-blue-700 border-blue-200/90';
    dotColor = 'bg-blue-600';
  } else if (normalized === 'sales rep' || normalized === 'sales_rep') {
    styleClass = 'bg-slate-100 text-slate-800 border-slate-200';
    dotColor = 'bg-slate-600';
  } else if (
    variant === 'gps' ||
    normalized === 'browser gps' ||
    normalized === 'genuine browser gps' ||
    normalized === 'verified gps'
  ) {
    styleClass = 'bg-teal-50 text-teal-800 border-teal-200/90';
    dotColor = 'bg-teal-600';
  } else if (variant === 'demo' || normalized === 'simulated' || normalized === 'test gps' || normalized === 'test location') {
    styleClass = 'bg-slate-100 text-slate-700 border-slate-300';
    dotColor = 'bg-slate-500';
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium border leading-tight ${styleClass} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${dotColor} shrink-0`} />
      <span>{status}</span>
    </span>
  );
}
