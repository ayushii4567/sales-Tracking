import React, { useState } from 'react';
import { Outlet, Navigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import ToastContainer from '../common/Toast';
import { PlayCircle, Clock } from 'lucide-react';

export default function AppLayout() {
  const { isAuthenticated, isSales, currentUser } = useAuth();
  const { getActiveVisitForEmployee } = useData();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const activeVisit = isSales && currentUser ? getActiveVisitForEmployee(currentUser.id) : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex antialiased">
      <Sidebar
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          isSidebarCollapsed ? 'lg:pl-[68px]' : 'lg:pl-64'
        }`}
      >
        <Navbar onToggleSidebar={() => setIsSidebarOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto pb-20 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar for Field Sales Reps */}
      {isSales && (
        <nav
          aria-label="Field Quick Navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-4 h-14 flex items-center justify-around"
        >
          <Link
            to="/employee/visit-action"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium py-1 px-4 rounded-md transition-colors ${
              location.pathname === '/employee/visit-action'
                ? 'text-blue-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <PlayCircle className="w-5 h-5" />
            <span>{activeVisit ? 'Active Visit' : 'Check In'}</span>
          </Link>

          <Link
            to="/employee/visits"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium py-1 px-4 rounded-md transition-colors ${
              location.pathname === '/employee/visits'
                ? 'text-blue-700 font-semibold'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Clock className="w-5 h-5" />
            <span>Visit History</span>
          </Link>
        </nav>
      )}

      <ToastContainer />
    </div>
  );
}
