import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  Menu,
  Calendar,
  LogOut,
  ChevronDown,
  Bell,
  Search,
  CheckCircle2
} from 'lucide-react';

const PAGE_TITLES = {
  '/admin/visits': 'Field Visits & Verification',
  '/admin/employees': 'Sales Representatives',
  '/employee/visit-action': 'On-Site Field Visit',
  '/employee/visits': 'My Visit Records'
};
const PAGE_SECTIONS = {
  '/admin/visits': 'Administration',
  '/admin/employees': 'Administration',
  '/employee/visit-action': 'Field Operations',
  '/employee/visits': 'Field Operations'
};

export default function Navbar({ onToggleSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, logout, isAdmin } = useAuth();
  const { selectedDate, setSelectedDate } = useData();

  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setIsUserMenuOpen(false);
      }
    }
    if (isUserMenuOpen) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isUserMenuOpen]);

  const availableDates = [
    { label: 'Today', value: '2026-10-14' },
    { label: 'Yesterday', value: '2026-10-13' },
    { label: '12 Oct 2026', value: '2026-10-12' },
    { label: '11 Oct 2026', value: '2026-10-11' },
    { label: 'All Dates', value: 'all' }
  ];

  const pageTitle = PAGE_TITLES[location.pathname] || 'Dashboard';
  const pageSection = PAGE_SECTIONS[location.pathname] || 'Workspace';

  const initials = currentUser?.name
    ? currentUser.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <header
      className="sticky top-0 z-30 bg-white"
      style={{ borderBottom: '1px solid #E2E8F0', boxShadow: '0 1px 2px rgba(15,23,42,0.03)' }}
    >
      <div className="px-4 sm:px-6 h-14 flex items-center justify-between gap-4">

        {/* LEFT: Mobile hamburger + Clean Breadcrumbs */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleSidebar}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-slate-400 font-medium hidden sm:inline shrink-0">
              {pageSection}
            </span>
            <span className="text-slate-300 hidden sm:inline text-xs">/</span>
            <h1 className="text-sm font-semibold text-slate-900 truncate tracking-tight">
              {pageTitle}
            </h1>
          </div>
        </div>

        {/* RIGHT: Live Status, Date Filter, Notifications & Profile */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">

          {/* System Online Status */}
          <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Live Sync Active</span>
          </div>

          {/* Date filter */}
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs"
            style={{ background: '#F8FAFC', borderColor: '#E2E8F0', color: '#475569' }}
          >
            <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-slate-500 font-medium text-[11px]">Date:</span>
            <select
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-medium text-slate-800 focus:outline-none cursor-pointer text-xs"
            >
              {availableDates.map((d) => (
                <option key={d.value} value={d.value}>{d.label}</option>
              ))}
            </select>
          </div>

          {/* Notifications icon */}
          <button
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors relative cursor-pointer"
            title="System Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-600 rounded-full"></span>
          </button>

          {/* User Profile */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              className="flex items-center gap-2.5 pl-1.5 pr-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {currentUser?.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200"
                />
              ) : (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[11px] font-bold"
                  style={{ background: '#0F172A' }}
                >
                  {initials}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{currentUser?.name}</p>
                <p className="text-[10px] text-slate-500 font-medium leading-tight">
                  {currentUser?.designation || (isAdmin ? 'Admin' : 'Sales Representative')}
                </p>
              </div>
              <ChevronDown
                className="w-3.5 h-3.5 text-slate-400 transition-transform duration-150"
                style={{ transform: isUserMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
              />
            </button>

            {/* Profile Dropdown */}
            {isUserMenuOpen && (
              <div
                className="absolute right-0 mt-1.5 w-60 bg-white rounded-xl border py-1.5 z-50 shadow-lg"
                style={{ borderColor: '#E2E8F0' }}
              >
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs font-semibold text-slate-900 leading-tight">{currentUser?.name}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">{currentUser?.email}</p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      ID: {currentUser?.id}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                      {isAdmin ? 'System Administrator' : 'Field Sales Rep'}
                    </span>
                  </div>
                </div>

                <div className="p-1">
                  <button
                    onClick={() => { logout(); setIsUserMenuOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs text-rose-600 font-medium rounded-lg flex items-center gap-2 cursor-pointer transition-colors hover:bg-rose-50"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
