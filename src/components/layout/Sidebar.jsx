import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import {
  Users,
  MapPin,
  PlayCircle,
  Clock,
  Shield,
  X,
  Compass,
  CheckCircle2,
  Building2
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose }) {
  const { isAdmin, currentUser } = useAuth();
  const { getActiveVisitForEmployee } = useData();

  const activeVisit = !isAdmin && currentUser ? getActiveVisitForEmployee(currentUser.id) : null;

  const adminNav = [
    { label: 'Visits & Live Tracking', path: '/admin/visits', icon: MapPin },
    { label: 'Sales Representatives', path: '/admin/employees', icon: Users }
  ];

  const employeeNav = [
    {
      label: activeVisit ? 'Visit In-Progress' : 'Start Field Visit',
      path: '/employee/visit-action',
      icon: PlayCircle,
      badge: activeVisit ? 'Active' : null
    },
    { label: 'Visit History', path: '/employee/visits', icon: Clock }
  ];

  const navItems = isAdmin ? adminNav : employeeNav;
  const sectionLabel = isAdmin ? 'Field Operations' : 'Sales Field Portal';

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 w-60 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 bg-slate-950 text-white ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
        style={{ borderRight: '1px solid #1E293B' }}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 h-14 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white tracking-wider shrink-0 shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-white font-semibold text-sm tracking-tight leading-none">
                  FieldTrack Pro
                </span>
                <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                  Enterprise
                </span>
              </div>
              <p className="text-[10px] mt-0.5 text-slate-400">
                Sales Field Tracking System
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Role Badge */}
        <div className="flex items-center justify-between px-5 py-2.5 shrink-0 bg-slate-900/60 border-b border-slate-850 text-xs">
          <div className="flex items-center gap-1.5 text-slate-400 text-[11px]">
            <Shield className="w-3.5 h-3.5 text-blue-400" />
            <span>Account Role</span>
          </div>
          <span className="font-semibold text-blue-400 text-[11px] tracking-wide uppercase">
            {isAdmin ? 'Administrator' : 'Sales Representative'}
          </span>
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto px-3 pt-4 pb-3 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">
            {sectionLabel}
          </div>

          <div className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => { if (window.innerWidth < 1024) onClose(); }}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white font-semibold shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Bottom System Status */}
        <div className="p-3.5 border-t border-slate-850 bg-slate-950">
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-blue-400" />
                <span>GPS Location Engine</span>
              </span>
              <span className="text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Ready
              </span>
            </div>
            <p className="text-[10px] text-slate-400 leading-normal">
              High-accuracy on-site check-in & check-out coordinates verification.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
