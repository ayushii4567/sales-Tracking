import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import Badge from '../../components/common/Badge';
import { formatDate, getGoogleMapsUrl } from '../../utils/formatters';
import {
  MapPin,
  Clock,
  Search,
  Calendar,
  ExternalLink,
  MessageSquare,
  Phone,
  User,
  AlertCircle,
  RefreshCw,
  RotateCcw,
  PlusCircle,
  ClipboardList
} from 'lucide-react';

export default function EmployeeVisitsPage() {
  const { currentUser } = useAuth();
  const { visits, isLoadingData, dataError, refreshData } = useData();

  const currentEmpId = currentUser?.id;

  const personalVisits = useMemo(
    () => (currentEmpId ? visits.filter((v) => v.employeeId === currentEmpId) : []),
    [visits, currentEmpId]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const uniqueDates = useMemo(
    () => Array.from(new Set(personalVisits.map((v) => v.date))).sort().reverse(),
    [personalVisits]
  );

  const stats = useMemo(() => {
    const completed = personalVisits.filter((v) => v.status === 'Completed');
    const durations = completed
      .map((v) => Number(v.durationMinutes))
      .filter((d) => Number.isFinite(d) && d >= 0);
    const avgMinutes =
      durations.length > 0
        ? Math.round(durations.reduce((acc, d) => acc + d, 0) / durations.length)
        : null;

    return {
      total: personalVisits.length,
      completed: completed.length,
      inProgress: personalVisits.filter((v) => v.status === 'In Progress').length,
      avgMinutes
    };
  }, [personalVisits]);

  const filteredVisits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return personalVisits.filter((v) => {
      const matchesSearch =
        !q ||
        v.customerName.toLowerCase().includes(q) ||
        v.personMet.toLowerCase().includes(q) ||
        (v.remarks && v.remarks.toLowerCase().includes(q)) ||
        (v.checkoutRemarks && v.checkoutRemarks.toLowerCase().includes(q));

      const matchesDate = selectedDate === 'All' ? true : v.date === selectedDate;
      const matchesStatus = selectedStatus === 'All' ? true : v.status === selectedStatus;
      return matchesSearch && matchesDate && matchesStatus;
    });
  }, [personalVisits, searchTerm, selectedDate, selectedStatus]);

  const hasActiveFilters = searchTerm.trim() !== '' || selectedDate !== 'All' || selectedStatus !== 'All';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedDate('All');
    setSelectedStatus('All');
  };

  return (
    <div className="space-y-4">
      {/* Header & Compact Personal KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Visit History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Chronological log of customer visits, check-in/out timings, and captured coordinates.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">Total Visits</p>
            <p className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
              {stats.total}
            </p>
          </div>
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">Completed</p>
            <p className="text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
              {stats.completed}
            </p>
          </div>
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">Avg Duration</p>
            <p className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
              {stats.avgMinutes !== null ? `${stats.avgMinutes}m` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Sync Error Alert */}
      {dataError && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{dataError}</span>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-rose-200 text-rose-700 font-medium hover:bg-rose-50 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Unified Filter & Visits List Container */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Integrated Filter Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search customer, person met, notes..."
              className="w-full h-9 pl-9 pr-3 text-[13px] rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
                <select
                  aria-label="Filter by visit date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-9 pl-8 pr-7 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#1D4ED8] cursor-pointer"
                >
                  <option value="All">All Dates</option>
                  {uniqueDates.map((d) => (
                    <option key={d} value={d}>
                      {formatDate(d)}
                    </option>
                  ))}
                </select>
              </div>

              <select
                aria-label="Filter by status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-9 px-2.5 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-9 inline-flex items-center gap-1 px-2.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Content Body */}
        {isLoadingData && personalVisits.length === 0 ? (
          <div className="divide-y divide-slate-200">
            {[1, 2, 3].map((row) => (
              <div key={row} className="p-4 space-y-3 animate-pulse">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-48 bg-slate-200 rounded" />
                  <div className="h-5 w-20 bg-slate-200 rounded" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="h-12 bg-slate-100 rounded-md" />
                  <div className="h-12 bg-slate-100 rounded-md" />
                  <div className="h-12 bg-slate-100 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredVisits.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
              <ClipboardList className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {hasActiveFilters ? 'No visits match your current filters' : 'No visits recorded yet'}
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {hasActiveFilters
                ? 'Try clearing your search query or selecting a different date or status filter.'
                : 'Start a customer field visit from Check-In to record coordinates and meeting notes.'}
            </p>
            <div className="mt-4">
              {hasActiveFilters ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Clear All Filters
                </button>
              ) : (
                <Link
                  to="/employee/visit-action"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-xs font-medium text-white"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  Start a Field Visit
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredVisits.map((v) => (
              <div
                key={v.id || v._id}
                className="p-4 hover:bg-slate-50/70 transition-colors space-y-3"
              >
                {/* Row Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <h3 className="font-semibold text-slate-900 text-sm truncate">
                      {v.customerName}
                    </h3>
                    <Badge status={v.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600 tabular-nums shrink-0">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDate(v.date)}
                    </span>
                    <span className="text-slate-300">&bull;</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {v.startTime}
                      {v.endTime ? ` — ${v.endTime}` : ''}
                    </span>
                    {v.durationMinutes !== undefined && v.durationMinutes !== null && (
                      <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] font-medium text-slate-700">
                        {v.durationMinutes} min
                      </span>
                    )}
                  </div>
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  {/* Person Met */}
                  <div className="p-2.5 rounded-md bg-slate-50/80 border border-slate-200/80">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                      Contact
                    </p>
                    <p className="font-medium text-slate-900 flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{v.personMet}</span>
                    </p>
                    {v.contactNumber && (
                      <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-mono tabular-nums">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        {v.contactNumber}
                      </p>
                    )}
                  </div>

                  {/* Check-in GPS */}
                  <div className="p-2.5 rounded-md bg-slate-50/80 border border-slate-200/80">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                      Check-In Coordinates
                    </p>
                    {v.checkInLocation ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-700 tabular-nums flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          {v.checkInLocation.latitude.toFixed(4)}, {v.checkInLocation.longitude.toFixed(4)}
                        </span>
                        <a
                          href={getGoogleMapsUrl(
                            v.checkInLocation.latitude,
                            v.checkInLocation.longitude
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#1D4ED8] hover:underline shrink-0"
                        >
                          Map <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">Coordinates unavailable</span>
                    )}
                  </div>

                  {/* Check-out GPS */}
                  <div className="p-2.5 rounded-md bg-slate-50/80 border border-slate-200/80">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                      Check-Out Coordinates
                    </p>
                    {v.checkOutLocation ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-slate-700 tabular-nums flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          {v.checkOutLocation.latitude.toFixed(4)}, {v.checkOutLocation.longitude.toFixed(4)}
                        </span>
                        <a
                          href={getGoogleMapsUrl(
                            v.checkOutLocation.latitude,
                            v.checkOutLocation.longitude
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#1D4ED8] hover:underline shrink-0"
                        >
                          Map <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        {v.status === 'In Progress' ? 'Visit in progress' : 'Not captured at check-out'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Remarks */}
                {(v.remarks || v.checkoutRemarks) && (
                  <div className="space-y-1.5 pt-0.5">
                    {v.remarks && (
                      <div className="text-xs text-slate-600 bg-slate-50/60 px-3 py-2 rounded-md border border-slate-200/70 flex items-start gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-medium text-slate-700">Check-in notes: </span>
                          <span>{v.remarks}</span>
                        </div>
                      </div>
                    )}
                    {v.checkoutRemarks && (
                      <div className="text-xs text-slate-600 bg-slate-50/60 px-3 py-2 rounded-md border border-slate-200/70 flex items-start gap-2">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-medium text-slate-700">Check-out notes: </span>
                          <span>{v.checkoutRemarks}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
