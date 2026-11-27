import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  Menu,
  Bell,
  RefreshCw,
  MapPin,
  Clock,
  AlertCircle
} from 'lucide-react';

const PAGE_TITLES = {
  '/admin/visits': 'Field Visits & Verification',
  '/admin/employees': 'Sales Representatives',
  '/employee/visit-action': 'Field Visit Operations',
  '/employee/visits': 'Visit History'
};

const PAGE_SECTIONS = {
  '/admin/visits': 'Administration',
  '/admin/employees': 'Administration',
  '/employee/visit-action': 'Sales Portal',
  '/employee/visits': 'Sales Portal'
};

export default function Navbar({ onToggleSidebar }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { currentUser, isAdmin } = useAuth();
  const { visits, isLoadingData, dataError, refreshData } = useData();

  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setIsNotifOpen(false);
      }
    }
    if (isNotifOpen) {
      document.addEventListener('mousedown', handleOutside);
    }
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isNotifOpen]);

  const pageTitle = PAGE_TITLES[location.pathname] || 'Dashboard';
  const pageSection = PAGE_SECTIONS[location.pathname] || 'Workspace';

  // Real notification items driven strictly by active database state (zero fake items)
  const activeVisitsList = isAdmin
    ? visits.filter((v) => v.status === 'In Progress')
    : visits.filter((v) => v.employeeId === currentUser?.id && v.status === 'In Progress');

  const alertCount = activeVisitsList.length + (dataError ? 1 : 0);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        {/* Left: Mobile Toggle + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 min-w-0 text-xs">
            <span className="font-semibold text-slate-500 hidden md:inline shrink-0">
              INS Track
            </span>
            <span className="text-slate-300 hidden md:inline">/</span>
            <span className="text-slate-400 font-medium hidden sm:inline shrink-0">
              {pageSection}
            </span>
            <span className="text-slate-300 hidden sm:inline">/</span>
            <h1 className="text-sm font-semibold text-slate-900 truncate">
              {pageTitle}
            </h1>
          </nav>
        </div>

        {/* Right: Sync & Notifications */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Manual Refresh Sync */}
          <button
            type="button"
            onClick={refreshData}
            disabled={isLoadingData}
            title="Sync latest records from server"
            aria-label="Sync records"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoadingData ? 'animate-spin' : ''}`} />
            <span className="hidden md:inline">Sync</span>
          </button>

          {/* Notifications Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setIsNotifOpen((v) => !v)}
              title="Active visits & system alerts"
              aria-label="Notifications"
              className="relative p-2 rounded-md border border-transparent hover:border-slate-200 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-blue-600 ring-2 ring-white" />
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-1.5 w-72 sm:w-80 bg-white rounded-lg border border-slate-200 shadow-lg z-50 overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900">
                    Live Activity ({alertCount})
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {isAdmin ? 'All Reps' : 'My Status'}
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {dataError && (
                    <div className="p-3 bg-rose-50/70 flex items-start gap-2.5 text-xs">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-rose-900">Connection Notice</p>
                        <p className="text-rose-700 text-[11px] mt-0.5">{dataError}</p>
                      </div>
                    </div>
                  )}

                  {activeVisitsList.length === 0 && !dataError ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No active visits in progress right now.
                    </div>
                  ) : (
                    activeVisitsList.map((v) => (
                      <button
                        key={v.id || v._id}
                        type="button"
                        onClick={() => {
                          setIsNotifOpen(false);
                          navigate(isAdmin ? '/admin/visits' : '/employee/visit-action');
                        }}
                        className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-slate-900 truncate">
                            {v.customerName}
                          </p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>
                              {isAdmin ? `${v.employeeName} • ` : ''}Checked in at {v.startTime}
                            </span>
                          </p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
