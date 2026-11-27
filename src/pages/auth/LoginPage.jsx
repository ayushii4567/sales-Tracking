import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  MapPin,
  X
} from 'lucide-react';

const PORTAL_PRESETS = [
  {
    role: 'admin',
    label: 'Admin Portal',
    description: 'System Management & Live Tracking',
    email: 'admin@inextsoftware.in',
    password: 'Admin@123',
    icon: Briefcase
  },
  {
    role: 'sales',
    label: 'Sales Representative',
    description: 'Field Visits & Client Check-In',
    email: 'rahul.verma@inextsoftware.in',
    password: 'Sales@123',
    icon: MapPin
  }
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [selectedRole, setSelectedRole] = useState('admin');
  const [identifier, setIdentifier] = useState('admin@inextsoftware.in');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSelectPreset = (preset) => {
    setSelectedRole(preset.role);
    setIdentifier(preset.email);
    setPassword(preset.password);
    setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!identifier.trim()) {
      setErrorMessage('Please enter your email address.');
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your account password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await login(identifier, password);
      setIsLoading(false);

      if (res && res.success) {
        if (res.user.role === 'admin') {
          navigate('/admin/visits', { replace: true });
        } else {
          navigate('/employee/visit-action', { replace: true });
        }
      } else {
        setErrorMessage(res?.error || 'Authentication failed. Please check your credentials.');
      }
    } catch {
      setIsLoading(false);
      setErrorMessage('Unable to reach authentication service. Please verify your connection.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[920px] bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Compact Brand Bar (Mobile / Tablet) */}
        <div className="lg:hidden bg-[#0B1324] px-5 py-4 flex items-center justify-between border-b border-slate-800 text-white">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-[#1D4ED8] flex items-center justify-center font-bold text-xs tracking-wider text-white">
              INS
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight leading-tight">INS Track</p>
              <p className="text-[11px] text-slate-400 leading-tight">iNext Software Solutions</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-800/90 text-slate-200 border border-slate-700">
            <ShieldCheck className="w-3 h-3 text-blue-400" />
            Portal
          </span>
        </div>

        {/* Left Side: Enterprise Product Panel (Desktop) */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#0B1324] p-8 text-white flex-col justify-between border-r border-slate-800">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div className="w-9 h-9 rounded-md bg-[#1D4ED8] flex items-center justify-center font-bold text-xs text-white tracking-wider">
                INS
              </div>
              <div>
                <h1 className="font-semibold text-sm tracking-tight text-white leading-tight">
                  INS Track
                </h1>
                <p className="text-[11px] text-slate-400 leading-tight mt-0.5">
                  iNext Software Solutions Pvt. Ltd.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded text-[11px] font-medium bg-slate-800/80 text-slate-200 border border-slate-700/80">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                Enterprise Field Operations
              </span>

              <h2 className="text-[22px] font-semibold text-white tracking-tight leading-snug">
                Sales Visit Tracking & Geolocation Platform
              </h2>

              <p className="text-[13px] text-slate-400 leading-relaxed">
                Manage field sales deployments, verify customer check-in coordinates, and audit server-timed visit records in one workspace.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Verified check-in &amp; check-out GPS coordinate capture</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Role-isolated Admin &amp; Field Sales Rep workspaces</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Server-derived visit timestamps &amp; duration logging</span>
              </div>
              <div className="flex items-start gap-2.5 text-xs text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>Direct Google Maps audit inspection links</span>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400">
            <span className="font-mono text-slate-300">Raipur, Chhattisgarh</span>
            <span>JWT &amp; TLS Secured</span>
          </div>
        </div>

        {/* Right Side: Sign-In Form */}
        <div className="lg:col-span-7 p-6 sm:p-9 lg:p-10 flex flex-col justify-center bg-white">
          <div className="flex items-start justify-between gap-3 mb-5 pb-3 border-b border-slate-200/80">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 tracking-tight">
                Sign in to your account
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select your authorized workspace panel below to sign in instantly.
              </p>
            </div>
            <span className="shrink-0 text-[11px] font-medium px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] border border-blue-200">
              Quick Access
            </span>
          </div>

          {/* 1-Click Panel Selector */}
          <div className="mb-5 space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              Choose Workspace Panel
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PORTAL_PRESETS.map((preset) => {
                const Icon = preset.icon;
                const isSelected = selectedRole === preset.role;
                return (
                  <button
                    key={preset.role}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`p-3 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'border-[#1D4ED8] bg-blue-50/50 ring-2 ring-blue-600/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-[#1D4ED8] text-white' : 'bg-slate-100 text-slate-600'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">
                          {preset.label}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate mt-0.5">
                          {preset.description}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-[#1D4ED8] shrink-0 ml-2" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start justify-between gap-2"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage('')}
                className="text-rose-400 hover:text-rose-700 p-0.5 rounded cursor-pointer shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-identifier"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="login-identifier"
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="name@inextsoftware.com"
                  autoComplete="username"
                  className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full h-10 pl-9 pr-10 rounded-md border border-slate-300 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-10 px-4 rounded-md font-semibold text-sm text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-blue-900 transition-colors flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed mt-1 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 pt-4 border-t border-slate-100 text-[11px] text-slate-500 text-center">
            Need account credentials or reactivation? Contact your system administrator.
          </p>
        </div>
      </div>

      <p className="mt-4 text-[11px] text-slate-400 text-center">
        iNext Software Solutions Pvt. Ltd., Raipur &bull; INS Track Field Operations
      </p>
    </div>
  );
}
