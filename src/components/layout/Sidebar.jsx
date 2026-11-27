import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import Avatar from '../common/Avatar';
import {
  Users,
  MapPin,
  PlayCircle,
  Clock,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut
} from 'lucide-react';

export default function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapse }) {
  const { isAdmin, currentUser, logout } = useAuth();
  const { getActiveVisitForEmployee } = useData();

  const handleLogout = () => {
    if (window.innerWidth < 1024) onClose();
    logout();
  };

  const activeVisit = !isAdmin && currentUser ? getActiveVisitForEmployee(currentUser.id) : null;

  const adminNav = [
    { label: 'Visits & Live Tracking', path: '/admin/visits', icon: MapPin },
    { label: 'Sales Representatives', path: '/admin/employees', icon: Users }
  ];

  const employeeNav = [
    {
      label: activeVisit ? 'Active Visit (Live)' : 'Start Field Visit',
      path: '/employee/visit-action',
      icon: PlayCircle,
      isLive: Boolean(activeVisit)
    },
    { label: 'Visit History', path: '/employee/visits', icon: Clock }
  ];

  const navItems = isAdmin ? adminNav : employeeNav;
  const sectionLabel = isAdmin ? 'Administration' : 'Field Operations';

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 flex flex-col bg-[#0B1324] text-white border-r border-[#182238] transition-all duration-200 ease-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0 shadow-2xl w-64' : '-translate-x-full'
        } ${isCollapsed ? 'lg:w-[68px]' : 'lg:w-64'}`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center h-14 shrink-0 border-b border-[#182238] ${
            isCollapsed ? 'lg:justify-center px-3' : 'justify-between px-4'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center font-bold text-[11px] text-white tracking-wider shrink-0">
              INS
            </div>
            <div className={`min-w-0 ${isCollapsed ? 'lg:hidden' : 'block'}`}>
              <div className="flex items-center gap-1.5">
                <span className="text-white font-semibold text-sm tracking-tight leading-none truncate">
                  INS Track
                </span>
              </div>
              <p className="text-[10px] mt-0.5 text-slate-400 truncate">
                iNext Software Solutions
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="lg:hidden p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-2.5 pt-4 pb-3 space-y-1">
          {!isCollapsed && (
            <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {sectionLabel}
            </div>
          )}

          <div className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={isCollapsed ? item.label : undefined}
                  onClick={() => {
                    if (window.innerWidth < 1024) onClose();
                  }}
                  className={({ isActive }) =>
                    `group flex items-center ${
                      isCollapsed ? 'lg:justify-center px-2.5' : 'justify-between px-3'
                    } py-2 rounded-md text-[13px] font-medium transition-colors border-l-2 ${
                      isActive
                        ? 'border-blue-500 bg-white/[0.08] text-white'
                        : 'border-transparent text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                          }`}
                        />
                        <span className={`truncate ${isCollapsed ? 'lg:hidden' : 'inline'}`}>
                          {item.label}
                        </span>
                      </div>
                      {item.isLive && !isCollapsed && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                          Live
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>

        {/* Bottom User Profile, Sign Out & Collapse Toggle */}
        <div className="p-2.5 border-t border-[#182238] space-y-2 shrink-0">
          {/* User Info & Sign Out */}
          {currentUser && (
            <div className={`rounded-lg bg-white/[0.04] border border-white/[0.08] ${isCollapsed ? 'p-1.5' : 'p-2.5'}`}>
              {isCollapsed ? (
                <div className="flex flex-col items-center gap-2">
                  <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
                  <button
                    type="button"
                    onClick={handleLogout}
                    title={`Sign Out (${currentUser.name})`}
                    aria-label="Sign Out"
                    className="w-full flex items-center justify-center p-2 rounded-md text-rose-400 hover:text-white hover:bg-rose-500/20 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-100 truncate leading-snug">
                        {currentUser.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate leading-tight">
                        {currentUser.designation || (isAdmin ? 'Administrator' : 'Sales Representative')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    title="Sign Out of INS Track"
                    aria-label="Sign Out"
                    className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-md text-xs font-medium text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:flex w-full items-center ${
              isCollapsed ? 'justify-center px-2' : 'justify-between px-2.5'
            } py-1.5 rounded-md text-xs text-slate-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer`}
          >
            {!isCollapsed && <span className="text-[11px] font-medium">Collapse Menu</span>}
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
