import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const DataContext = createContext();

export function DataProvider({ children }) {
  const { isAuthenticated, isAdmin, token } = useAuth();

  // Strictly API-backed state (no dummy seed fallback in production)
  const [employees, setEmployees] = useState([]);
  const [visits, setVisits] = useState([]);
  const [orders] = useState([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState(null);
  const [toasts, setToasts] = useState([]);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    if (!isAuthenticated || !token) {
      setEmployees([]);
      setVisits([]);
      setDataError(null);
      return;
    }

    setIsLoadingData(true);
    setDataError(null);

    try {
      const visitRes = await api.getVisits();
      if (visitRes && visitRes.success && Array.isArray(visitRes.visits)) {
        setVisits(visitRes.visits);
      } else if (visitRes && !visitRes.success) {
        setDataError(visitRes.message || 'Failed to load visit records.');
      }

      if (isAdmin) {
        const empRes = await api.getEmployees();
        if (empRes && empRes.success && Array.isArray(empRes.employees)) {
          setEmployees(empRes.employees);
        } else if (empRes && !empRes.success) {
          setDataError(empRes.message || 'Failed to load sales representatives.');
        }
      } else {
        setEmployees([]);
      }
    } catch (err) {
      setDataError(err?.message || 'Unable to connect to backend server.');
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated, isAdmin, token]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // EMPLOYEE ACTIONS
  const addEmployee = async (newEmpData) => {
    try {
      const res = await api.addEmployee(newEmpData);
      if (res && res.success && res.employee) {
        setEmployees((prev) => [res.employee, ...prev]);
        showToast(`Representative ${res.employee.name} (${res.employee.id}) registered.`, 'success');
        return { success: true, employee: res.employee };
      }
      const msg = res?.message || 'Failed to register representative.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Network error: Could not create employee.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const updateEmployee = async (id, updatedFields) => {
    try {
      const res = await api.updateEmployee(id, updatedFields);
      if (res && res.success && res.employee) {
        setEmployees((prev) =>
          prev.map((emp) => (emp.id === id || emp._id === id ? { ...emp, ...res.employee } : emp))
        );
        showToast('Representative profile updated.', 'info');
        return { success: true, employee: res.employee };
      }
      const msg = res?.message || 'Failed to update representative.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Network error: Could not update employee.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const toggleEmployeeStatus = async (id) => {
    try {
      const res = await api.toggleEmployeeStatus(id);
      if (res && res.success && res.employee) {
        setEmployees((prev) =>
          prev.map((emp) =>
            emp.id === id || emp._id === id ? { ...emp, status: res.employee.status } : emp
          )
        );
        showToast(`Account marked ${res.employee.status}.`, 'info');
        return { success: true };
      }
      const msg = res?.message || 'Failed to update status.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Network error: Could not update status.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  // VISIT ACTIONS
  const startVisit = async (visitData) => {
    try {
      const res = await api.checkInVisit(visitData);
      if (res && res.success && res.visit) {
        setVisits((prev) => [res.visit, ...prev]);
        showToast(`Check-in recorded at ${visitData.customerName}.`, 'success');
        return { success: true, visit: res.visit };
      }
      const msg = res?.message || 'Unable to record check-in.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Network error: Check-in was NOT saved. Please retry.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const endVisit = async (visitPayload) => {
    const visitId = typeof visitPayload === 'object' ? visitPayload.visitId : visitPayload;
    const checkOutLocation = typeof visitPayload === 'object' ? visitPayload.checkOutLocation : arguments[1];
    const remarks = typeof visitPayload === 'object' ? visitPayload.finalRemarks : arguments[2];

    try {
      const res = await api.checkOutVisit(visitId, {
        checkOutLocation,
        checkoutRemarks: remarks
      });
      if (res && res.success && res.visit) {
        setVisits((prev) =>
          prev.map((v) => (v.id === visitId || v._id === visitId ? res.visit : v))
        );
        showToast('Visit completed & check-out coordinates saved.', 'success');
        return { success: true, visit: res.visit };
      }
      const msg = res?.message || 'Unable to complete visit.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    } catch (err) {
      const msg = err?.message || 'Network error: Check-out failed. Please retry.';
      showToast(msg, 'error');
      return { success: false, message: msg };
    }
  };

  const getActiveVisitForEmployee = (empId) => {
    return visits.find((v) => v.employeeId === empId && v.status === 'In Progress') || null;
  };

  const value = {
    employees,
    visits,
    orders,
    isLoadingData,
    dataError,
    toasts,
    selectedDate,
    setSelectedDate,
    showToast,
    removeToast,
    refreshData,
    addEmployee,
    updateEmployee,
    toggleEmployeeStatus,
    startVisit,
    endVisit,
    getActiveVisitForEmployee
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error('useData must be used within a DataProvider');
  return context;
}
