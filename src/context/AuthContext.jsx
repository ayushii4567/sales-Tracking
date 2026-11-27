import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { getStoredData, setStoredData, STORAGE_KEYS } from '../utils/storage';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || '');
  const [currentUser, setCurrentUser] = useState(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      return getStoredData(STORAGE_KEYS.AUTH_USER, null);
    }
    return null;
  });

  useEffect(() => {
    if (currentUser) {
      setStoredData(STORAGE_KEYS.AUTH_USER, currentUser);
    } else {
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    }
  }, [currentUser]);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }, [token]);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    localStorage.removeItem('token');
    setCurrentUser(null);
    setToken('');
  }, []);

  // Automatically clear session if backend rejects active token (401) or account is deactivated (403)
  useEffect(() => {
    const handleAuthRevoked = () => {
      logout();
    };
    window.addEventListener('ins:auth-revoked', handleAuthRevoked);
    return () => window.removeEventListener('ins:auth-revoked', handleAuthRevoked);
  }, [logout]);

  // Verify active token against backend on startup to catch expired/revoked/inactive sessions
  useEffect(() => {
    let cancelled = false;
    async function verifySession() {
      if (!token) return;
      try {
        const res = await api.getMe();
        if (cancelled) return;
        if (res && res.success && res.user) {
          setCurrentUser(res.user);
        } else if (res.httpStatus === 401 || res.httpStatus === 403) {
          logout();
        }
      } catch {
        // Keep current cached user state only if transient network issue, backend still enforces JWT per request
      }
    }
    verifySession();
    return () => {
      cancelled = true;
    };
  }, [token, logout]);

  const login = async (identifier, password) => {
    try {
      const response = await api.login({ employeeId: identifier, password });
      if (response && response.success && response.token) {
        // Persist synchronously BEFORE updating state so child DataProvider useEffect reads valid token on first render
        localStorage.setItem('token', response.token);
        setStoredData(STORAGE_KEYS.AUTH_USER, response.user);
        setToken(response.token);
        setCurrentUser(response.user);
        return { success: true, user: response.user };
      }
      return { success: false, error: response?.message || 'Invalid credentials.' };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Unable to connect to server. Please check your network connection.'
      };
    }
  };

  const value = {
    currentUser,
    token,
    isAuthenticated: Boolean(currentUser && token),
    isAdmin: currentUser?.role === 'admin',
    isSales: currentUser?.role === 'sales_rep',
    login,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
