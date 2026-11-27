import React, { useMemo, useState } from 'react';
import { useData } from '../../context/DataContext';
import Drawer from '../../components/common/Drawer';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import { formatDate, getGoogleMapsUrl } from '../../utils/formatters';
import {
  MapPin,
  Search,
  Filter,
  ExternalLink,
  Clock,
  Eye,
  Calendar,
  User,
  MessageSquare,
  Navigation,
  Copy,
  RotateCcw,
  AlertCircle,
  RefreshCw,
  Phone,
  ClipboardList
} from 'lucide-react';

export default function VisitTrackingAdmin() {
  const { visits, employees, isLoadingData, dataError, refreshData, showToast } = useData();

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmpId, setSelectedEmpId] = useState('All');
  const [selectedDate, setSelectedDate] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  // Inspection Drawer (ID tracked so live Sync updates open drawer automatically)
  const [activeInspectionVisitId, setActiveInspectionVisitId] = useState(null);
  const activeInspectionVisit = useMemo(
    () =>
      activeInspectionVisitId
        ? visits.find((v) => (v.id || v._id) === activeInspectionVisitId) || null
        : null,
    [visits, activeInspectionVisitId]
  );

  const employeeLookup = useMemo(() => {
    const map = {};
    for (const emp of employees) {
      map[emp.id] = emp;
    }
    return map;
  }, [employees]);

  const uniqueDates = useMemo(
    () => Array.from(new Set(visits.map((v) => v.date))).sort().reverse(),
    [visits]
  );

  const summaryCounts = useMemo(() => {
    let inProgress = 0;
    let completed = 0;
    for (const v of visits) {
      if (v.status === 'In Progress') inProgress += 1;
      else if (v.status === 'Completed') completed += 1;
    }
    return { total: visits.length, inProgress, completed };
  }, [visits]);

  const filteredVisits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return visits.filter((v) => {
      const matchesSearch =
        !q ||
        v.customerName.toLowerCase().includes(q) ||
        v.personMet.toLowerCase().includes(q) ||
        v.employeeName.toLowerCase().includes(q) ||
        v.employeeId.toLowerCase().includes(q) ||
        (v.remarks && v.remarks.toLowerCase().includes(q)) ||
        (v.checkoutRemarks && v.checkoutRemarks.toLowerCase().includes(q));

      const matchesEmp = selectedEmpId === 'All' ? true : v.employeeId === selectedEmpId;
      const matchesDate = selectedDate === 'All' ? true : v.date === selectedDate;
      const matchesStatus = selectedStatus === 'All' ? true : v.status === selectedStatus;

      return matchesSearch && matchesEmp && matchesDate && matchesStatus;
    });
  }, [visits, searchTerm, selectedEmpId, selectedDate, selectedStatus]);

  const hasActiveFilters =
    searchTerm.trim() !== '' ||
    selectedEmpId !== 'All' ||
    selectedDate !== 'All' ||
    selectedStatus !== 'All';

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedEmpId('All');
    setSelectedDate('All');
    setSelectedStatus('All');
  };

  const handleCopyCoordinates = (lat, lng, label) => {
    const text = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
    navigator.clipboard?.writeText(text);
    showToast(`Copied ${label} (${text})`, 'info');
  };

  return (
    <div className="space-y-4">
      {/* Page Header & Compact Summary Strip */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Visit Tracking
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Verify field check-in and check-out GPS logs, visit durations, and customer interaction remarks.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">Total Logged</p>
            <p className="text-base font-semibold text-slate-900 tabular-nums mt-0.5">
              {summaryCounts.total}
            </p>
          </div>
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">In Progress</p>
            <p className="text-base font-semibold text-amber-700 tabular-nums mt-0.5">
              {summaryCounts.inProgress}
            </p>
          </div>
          <div className="px-3 py-2 rounded-md bg-slate-50 border border-slate-200">
            <p className="text-[11px] font-medium text-slate-500">Completed</p>
            <p className="text-base font-semibold text-emerald-700 tabular-nums mt-0.5">
              {summaryCounts.completed}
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

      {/* Unified Filter Toolbar + Table Workspace */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Filter Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="relative w-full xl:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search customer, rep, person met, remarks..."
              className="w-full h-9 pl-9 pr-3 text-[13px] rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Employee Dropdown */}
            <div className="relative flex items-center">
              <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Filter by sales representative"
                value={selectedEmpId}
                onChange={(e) => setSelectedEmpId(e.target.value)}
                className="h-9 pl-8 pr-6 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All Sales Reps</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.id})
                  </option>
                ))}
              </select>
            </div>

            {/* Date Dropdown */}
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Filter by date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-9 pl-8 pr-6 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#1D4ED8] cursor-pointer"
              >
                <option value="All">All Dates</option>
                {uniqueDates.map((d) => (
                  <option key={d} value={d}>
                    {formatDate(d)}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Dropdown */}
            <div className="relative flex items-center">
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Filter by visit status"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-9 pl-8 pr-6 bg-white border border-slate-300 rounded-md text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#1D4ED8] cursor-pointer"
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
                className="h-9 inline-flex items-center gap-1 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}

            <span className="text-[11px] font-medium text-slate-500 tabular-nums ml-auto xl:ml-2">
              {filteredVisits.length} of {visits.length} visits
            </span>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4 whitespace-nowrap">Customer / Account</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Sales Representative</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Contact Met</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Check-In GPS</th>
                <th className="py-2.5 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px]">
              {isLoadingData && visits.length === 0 ? (
                [1, 2, 3, 4].map((skeleton) => (
                  <tr key={skeleton} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-36 bg-slate-200 rounded mb-1.5" />
                      <div className="h-2.5 w-20 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-24 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-32 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="h-5 w-20 bg-slate-200 rounded mx-auto" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-7 w-16 bg-slate-200 rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredVisits.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                      <ClipboardList className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {hasActiveFilters ? 'No visits match the active filters' : 'No visits recorded yet'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {hasActiveFilters
                        ? 'Adjust or reset your filters to view other logged field visits.'
                        : 'Field visits submitted by sales representatives will appear here for inspection.'}
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-4 inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset Filters
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredVisits.map((v) => {
                  const rep = employeeLookup[v.employeeId];
                  return (
                    <tr
                      key={v.id || v._id}
                      onClick={() => setActiveInspectionVisitId(v.id || v._id)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {/* Customer */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{v.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                          {v.id}
                        </div>
                      </td>

                      {/* Sales Rep */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Avatar src={rep?.avatar} name={v.employeeName} size="xs" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">
                              {v.employeeName}
                            </div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {rep?.designation || 'Sales Representative'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact Met */}
                      <td className="py-3 px-4">
                        <div className="text-slate-700 font-medium">{v.personMet}</div>
                        {v.contactNumber && (
                          <div className="text-[11px] text-slate-400 font-mono tabular-nums mt-0.5">
                            {v.contactNumber}
                          </div>
                        )}
                      </td>

                      {/* Date & Time */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-800 tabular-nums">
                          {formatDate(v.date)}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 tabular-nums">
                          <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>
                            {v.startTime}
                            {v.endTime ? ` — ${v.endTime}` : ''}
                          </span>
                          {v.durationMinutes !== undefined && v.durationMinutes !== null && (
                            <span className="text-[10px] font-mono font-medium bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">
                              {v.durationMinutes}m
                            </span>
                          )}
                        </div>
                      </td>

                      {/* GPS Coordinates */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {v.checkInLocation ? (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-1 text-slate-700 font-mono text-[11px] tabular-nums">
                              <MapPin className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                              <span>
                                {v.checkInLocation.latitude.toFixed(4)},{' '}
                                {v.checkInLocation.longitude.toFixed(4)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px]">
                              {v.checkInLocation.accuracy && (
                                <span className="text-slate-400 font-mono tabular-nums">
                                  &plusmn;{v.checkInLocation.accuracy}m
                                </span>
                              )}
                              <a
                                href={getGoogleMapsUrl(
                                  v.checkInLocation.latitude,
                                  v.checkInLocation.longitude
                                )}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-0.5 text-[#1D4ED8] hover:underline font-medium"
                              >
                                Map <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">Unavailable</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <Badge status={v.status} />
                      </td>

                      {/* Inspection Action */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveInspectionVisitId(v.id || v._id);
                          }}
                          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Visit Inspection Drawer */}
      <Drawer
        isOpen={!!activeInspectionVisit}
        onClose={() => setActiveInspectionVisitId(null)}
        title="Visit Audit & GPS Inspection"
        subtitle={activeInspectionVisit ? `Record ${activeInspectionVisit.id}` : undefined}
        width="max-w-xl"
      >
        {activeInspectionVisit && (
          <div className="space-y-5 text-xs">
            {/* Customer & Rep Overview */}
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {activeInspectionVisit.customerName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Contact met:{' '}
                    <span className="font-medium text-slate-900">
                      {activeInspectionVisit.personMet}
                    </span>
                  </p>
                  {activeInspectionVisit.contactNumber && (
                    <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5 flex items-center gap-1">
                      <Phone className="w-3 h-3 text-slate-400" />
                      {activeInspectionVisit.contactNumber}
                    </p>
                  )}
                </div>
                <Badge status={activeInspectionVisit.status} />
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <Avatar
                    src={employeeLookup[activeInspectionVisit.employeeId]?.avatar}
                    name={activeInspectionVisit.employeeName}
                    size="xs"
                  />
                  <span className="font-medium text-slate-800">
                    {activeInspectionVisit.employeeName}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    ({activeInspectionVisit.employeeId})
                  </span>
                </div>
                <span className="text-slate-600 font-medium tabular-nums">
                  {formatDate(activeInspectionVisit.date)}
                </span>
              </div>
            </div>

            {/* Visit Timings */}
            <div className="space-y-2.5">
              <h4 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Server-Recorded Timestamps
              </h4>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-md bg-white border border-slate-200">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                    Check-In
                  </p>
                  <p className="text-[13px] font-semibold text-slate-900 mt-1 tabular-nums">
                    {activeInspectionVisit.startTime}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-white border border-slate-200">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                    Check-Out
                  </p>
                  <p className="text-[13px] font-semibold text-slate-900 mt-1 tabular-nums">
                    {activeInspectionVisit.endTime || 'Ongoing'}
                  </p>
                </div>
                <div className="p-3 rounded-md bg-white border border-slate-200">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                    Duration
                  </p>
                  <p className="text-[13px] font-semibold text-slate-900 mt-1 tabular-nums">
                    {activeInspectionVisit.durationMinutes !== undefined &&
                    activeInspectionVisit.durationMinutes !== null
                      ? `${activeInspectionVisit.durationMinutes} min`
                      : 'Active'}
                  </p>
                </div>
              </div>
            </div>

            {/* Geolocation Verification */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <h4 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Geolocation Audit Trail
              </h4>

              {/* Check-In GPS */}
              <div className="p-3.5 rounded-md border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Check-In Coordinates
                  </span>
                  {activeInspectionVisit.checkInLocation && (
                    <Badge
                      status={
                        activeInspectionVisit.checkInLocation.isSimulated
                          ? 'Dev Test GPS'
                          : 'Browser GPS'
                      }
                      variant={
                        activeInspectionVisit.checkInLocation.isSimulated ? 'demo' : 'gps'
                      }
                    />
                  )}
                </div>

                {activeInspectionVisit.checkInLocation ? (
                  <>
                    <div className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-2 rounded border border-slate-200/80">
                      <span className="font-mono text-xs text-slate-800 tabular-nums">
                        {activeInspectionVisit.checkInLocation.latitude.toFixed(6)},{' '}
                        {activeInspectionVisit.checkInLocation.longitude.toFixed(6)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyCoordinates(
                            activeInspectionVisit.checkInLocation.latitude,
                            activeInspectionVisit.checkInLocation.longitude,
                            'Check-In GPS'
                          )
                        }
                        className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                        title="Copy coordinates"
                        aria-label="Copy check-in coordinates"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        Accuracy:{' '}
                        {activeInspectionVisit.checkInLocation.accuracy
                          ? `±${activeInspectionVisit.checkInLocation.accuracy}m`
                          : 'N/A'}
                        {activeInspectionVisit.checkInLocation.address
                          ? ` • ${activeInspectionVisit.checkInLocation.address}`
                          : ''}
                      </span>
                      <a
                        href={getGoogleMapsUrl(
                          activeInspectionVisit.checkInLocation.latitude,
                          activeInspectionVisit.checkInLocation.longitude
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                      >
                        Open in Google Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-400">
                    GPS coordinates were not recorded at check-in.
                  </p>
                )}
              </div>

              {/* Check-Out GPS */}
              <div className="p-3.5 rounded-md border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    Check-Out Coordinates
                  </span>
                  {activeInspectionVisit.checkOutLocation && (
                    <Badge
                      status={
                        activeInspectionVisit.checkOutLocation.isSimulated
                          ? 'Dev Test GPS'
                          : 'Browser GPS'
                      }
                      variant={
                        activeInspectionVisit.checkOutLocation.isSimulated ? 'demo' : 'gps'
                      }
                    />
                  )}
                </div>

                {activeInspectionVisit.checkOutLocation ? (
                  <>
                    <div className="flex items-center justify-between gap-2 bg-slate-50 px-2.5 py-2 rounded border border-slate-200/80">
                      <span className="font-mono text-xs text-slate-800 tabular-nums">
                        {activeInspectionVisit.checkOutLocation.latitude.toFixed(6)},{' '}
                        {activeInspectionVisit.checkOutLocation.longitude.toFixed(6)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyCoordinates(
                            activeInspectionVisit.checkOutLocation.latitude,
                            activeInspectionVisit.checkOutLocation.longitude,
                            'Check-Out GPS'
                          )
                        }
                        className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                        title="Copy coordinates"
                        aria-label="Copy check-out coordinates"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        Accuracy:{' '}
                        {activeInspectionVisit.checkOutLocation.accuracy
                          ? `±${activeInspectionVisit.checkOutLocation.accuracy}m`
                          : 'N/A'}
                        {activeInspectionVisit.checkOutLocation.address
                          ? ` • ${activeInspectionVisit.checkOutLocation.address}`
                          : ''}
                      </span>
                      <a
                        href={getGoogleMapsUrl(
                          activeInspectionVisit.checkOutLocation.latitude,
                          activeInspectionVisit.checkOutLocation.longitude
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#1D4ED8] hover:underline"
                      >
                        Open in Google Maps <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </>
                ) : (
                  <p className="text-slate-400">
                    {activeInspectionVisit.status === 'In Progress'
                      ? 'Pending — representative has not checked out yet.'
                      : 'Check-out coordinates unavailable when visit ended.'}
                  </p>
                )}
              </div>
            </div>

            {/* Remarks */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <h4 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Visit Notes &amp; Remarks
              </h4>

              <div className="space-y-2">
                <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                    Check-In Purpose
                  </p>
                  <p className="text-slate-700 leading-relaxed">
                    {activeInspectionVisit.remarks || 'No check-in notes recorded.'}
                  </p>
                </div>

                {activeInspectionVisit.checkoutRemarks && (
                  <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 mb-1">
                      Check-Out Summary
                    </p>
                    <p className="text-slate-700 leading-relaxed">
                      {activeInspectionVisit.checkoutRemarks}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
