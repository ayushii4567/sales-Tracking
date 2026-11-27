import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppLayout from './components/layout/AppLayout';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';

// Admin Pages
import EmployeeManagement from './pages/admin/EmployeeManagement';
import VisitTrackingAdmin from './pages/admin/VisitTrackingAdmin';

// Employee Pages
import VisitActionPage from './pages/employee/VisitActionPage';
import EmployeeVisitsPage from './pages/employee/EmployeeVisitsPage';

/**
 * Role-Based Route Guard Component
 */
function ProtectedRoleRoute({ allowedRole, children }) {
  const { isAuthenticated, currentUser } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (currentUser?.role !== allowedRole) {
    const fallback = currentUser?.role === 'admin' ? '/admin/visits' : '/employee/visit-action';
    return <Navigate to={fallback} replace />;
  }

  return children;
}

export default function AppRouter() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <Routes>
      {/* Public Login Route */}
      <Route
        path="/login"
        element={
          isAuthenticated ? (
            <Navigate to={isAdmin ? '/admin/visits' : '/employee/visit-action'} replace />
          ) : (
            <LoginPage />
          )
        }
      />

      {/* Main Authenticated Layout */}
      <Route path="/" element={<AppLayout />}>
        {/* Default redirect to appropriate dashboard */}
        <Route
          index
          element={
            <Navigate
              to={isAdmin ? '/admin/visits' : '/employee/visit-action'}
              replace
            />
          }
        />

        {/* ADMIN ROUTES */}
        <Route
          path="admin/dashboard"
          element={<Navigate to="/admin/visits" replace />}
        />
        <Route
          path="admin/visits"
          element={
            <ProtectedRoleRoute allowedRole="admin">
              <VisitTrackingAdmin />
            </ProtectedRoleRoute>
          }
        />
        <Route
          path="admin/employees"
          element={
            <ProtectedRoleRoute allowedRole="admin">
              <EmployeeManagement />
            </ProtectedRoleRoute>
          }
        />

        {/* SALES EMPLOYEE ROUTES */}
        <Route
          path="employee/dashboard"
          element={<Navigate to="/employee/visit-action" replace />}
        />
        <Route
          path="employee/visit-action"
          element={
            <ProtectedRoleRoute allowedRole="sales_rep">
              <VisitActionPage />
            </ProtectedRoleRoute>
          }
        />
        <Route
          path="employee/visits"
          element={
            <ProtectedRoleRoute allowedRole="sales_rep">
              <EmployeeVisitsPage />
            </ProtectedRoleRoute>
          }
        />
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
