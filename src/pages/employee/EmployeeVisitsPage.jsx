import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import Badge from '../../components/common/Badge';
import { formatDate, formatCoordinates, getGoogleMapsUrl } from '../../utils/formatters';
import {
  MapPin,
  Clock,
  Search,
  Calendar,
  ExternalLink,
  MessageSquare,
  Compass
} from 'lucide-react';

export default function EmployeeVisitsPage() {
  const { currentUser } = useAuth();
  const { visits } = useData();

  const currentEmpId = currentUser?.id;

  // Personal records only
  const personalVisits = currentEmpId ? visits.filter((v) => v.employeeId === currentEmpId) : [];

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDate, setSelectedDate] = useState('All');

  const uniqueDates = Array.from(new Set(personalVisits.map((v) => v.date))).sort().reverse();

  const filteredVisits = personalVisits.filter((v) => {
    const matchesSearch =
      v.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.personMet.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.remarks && v.remarks.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesDate = selectedDate === 'All' ? true : v.date === selectedDate;
    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            My Field Visit History
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Personal chronological record of customer visits, timings, and verified GPS coordinates.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 px-3 py-1 rounded-lg text-xs font-semibold text-slate-700 self-start sm:self-auto">
          {personalVisits.length} Lifetime Visits
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer, person met, notes..."
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-hidden focus:border-blue-600 focus:ring-1 focus:ring-blue-600 bg-white"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <select
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 focus:outline-hidden cursor-pointer"
          >
            <option value="All">All Visit Dates</option>
            {uniqueDates.map((d) => (
              <option key={d} value={d}>
                {formatDate(d)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Visits Cards Grid */}
      <div className="space-y-2.5">
        {filteredVisits.length === 0 ? (
          <div className="bg-white rounded-xl p-10 text-center text-slate-400 border border-slate-200 text-xs">
            No visits found matching your search.
          </div>
        ) : (
          filteredVisits.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-xl p-4 border border-slate-200 shadow-2xs hover:border-slate-300 transition-colors space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900 text-xs sm:text-sm">
                    {v.customerName}
                  </h3>
                  <Badge status={v.status} />
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
                  <span>{formatDate(v.date)}</span>
                  <span>•</span>
                  <span>{v.startTime} {v.endTime ? `— ${v.endTime}` : ''}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-semibold block">Person Met</span>
                  <span className="font-medium text-slate-800">{v.personMet}</span>
                </div>

                <div>
                  <span className="text-slate-400 text-[10px] uppercase font-semibold block">Check-in Location</span>
                  {v.checkInLocation ? (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-700 text-[11px]">
                        {v.checkInLocation.latitude.toFixed(4)}, {v.checkInLocation.longitude.toFixed(4)}
                      </span>
                      <a
                        href={getGoogleMapsUrl(v.checkInLocation.latitude, v.checkInLocation.longitude)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline font-medium text-[10px] flex items-center gap-0.5"
                      >
                        Google Map <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  ) : (
                    <span className="text-slate-400">GPS not available</span>
                  )}
                </div>
              </div>

              {v.remarks && (
                <div className="text-xs text-slate-600 bg-white p-2 rounded-lg border border-slate-100 flex items-start gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>"{v.remarks}"</span>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
