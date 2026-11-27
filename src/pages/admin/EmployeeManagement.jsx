import React, { useMemo, useRef, useState } from 'react';
import { useData } from '../../context/DataContext';
import Modal from '../../components/common/Modal';
import Drawer from '../../components/common/Drawer';
import Badge from '../../components/common/Badge';
import Avatar from '../../components/common/Avatar';
import { formatDate } from '../../utils/formatters';
import {
  UserPlus,
  Search,
  Edit2,
  Eye,
  EyeOff,
  Lock,
  Power,
  ShieldCheck,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Copy,
  Upload,
  Trash2,
  RotateCcw,
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Users
} from 'lucide-react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,18}$/;

export default function EmployeeManagement() {
  const {
    employees,
    visits,
    isLoadingData,
    dataError,
    refreshData,
    addEmployee,
    updateEmployee,
    toggleEmployeeStatus,
    showToast
  } = useData();

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals & Drawers State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [statusConfirmTarget, setStatusConfirmTarget] = useState(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);

  const selectedEmployee = useMemo(
    () => (selectedEmployeeId ? employees.find((e) => e.id === selectedEmployeeId) || null : null),
    [employees, selectedEmployeeId]
  );

  // Shared Form State (Add & Edit)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    territory: 'Raipur Central & Pandri',
    password: '',
    avatar: '',
    status: 'Active'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Raw image file exceeds 5 MB limit.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const dataUrl = uploadEvent.target?.result;
      if (!dataUrl || typeof dataUrl !== 'string') return;

      const img = new Image();
      img.onload = () => {
        const maxDim = 256;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);

        if (compressedUrl.length > 500000) {
          showToast('Compressed image exceeds upload limit. Choose a smaller image.', 'error');
          return;
        }

        setFormData((prev) => ({ ...prev, avatar: compressedUrl }));
        showToast(`Photo "${file.name}" prepared for upload.`, 'success');
      };
      img.onerror = () => {
        showToast('Could not read the selected image file.', 'error');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  // Precompute visit stats per employee from real visits
  const visitStatsByEmployee = useMemo(() => {
    const map = {};
    for (const v of visits) {
      if (!map[v.employeeId]) {
        map[v.employeeId] = { total: 0, completed: 0, active: false };
      }
      map[v.employeeId].total += 1;
      if (v.status === 'Completed') map[v.employeeId].completed += 1;
      if (v.status === 'In Progress') map[v.employeeId].active = true;
    }
    return map;
  }, [visits]);

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    for (const emp of employees) {
      if (emp.status === 'Active') active += 1;
      else inactive += 1;
    }
    return { total: employees.length, active, inactive };
  }, [employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesSearch =
        !q ||
        emp.name.toLowerCase().includes(q) ||
        emp.id.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        (emp.phone && emp.phone.toLowerCase().includes(q)) ||
        (emp.territory && emp.territory.toLowerCase().includes(q));

      const matchesStatus = statusFilter === 'All' ? true : emp.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [employees, searchTerm, statusFilter]);

  const hasActiveFilters = searchTerm.trim() !== '' || statusFilter !== 'All';

  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('All');
  };

  const validateForm = (isEdit = false) => {
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Full name is required.';
    if (!formData.email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    if (!formData.phone.trim()) {
      errors.phone = 'Mobile number is required.';
    } else if (!PHONE_REGEX.test(formData.phone.trim())) {
      errors.phone = 'Mobile number must be 7 to 18 digits/characters.';
    }
    if (!isEdit) {
      if (!formData.password || formData.password.length < 8) {
        errors.password = 'Initial password must be at least 8 characters.';
      }
    } else if (formData.password && formData.password.length < 8) {
      errors.password = 'Replacement password must be at least 8 characters.';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      email: '',
      phone: '',
      territory: 'Raipur Central & Pandri',
      password: '',
      avatar: '',
      status: 'Active'
    });
    setShowPassword(false);
    setFormErrors({});
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (emp) => {
    setSelectedEmployeeId(emp.id);
    setFormData({
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      territory: emp.territory || '',
      password: '',
      avatar: emp.avatar || '',
      status: emp.status
    });
    setShowPassword(false);
    setFormErrors({});
    setIsEditModalOpen(true);
  };

  const handleOpenDrawer = (emp) => {
    setSelectedEmployeeId(emp.id);
    setIsDrawerOpen(true);
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (isSubmitting || !validateForm(false)) return;

    setIsSubmitting(true);
    const res = await addEmployee(formData);
    setIsSubmitting(false);

    if (res && res.success) {
      setIsAddModalOpen(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (isSubmitting || !selectedEmployee || !validateForm(true)) return;

    const payload = { ...formData };
    if (!payload.password) {
      delete payload.password;
    }

    setIsSubmitting(true);
    const res = await updateEmployee(selectedEmployee.id, payload);
    setIsSubmitting(false);

    if (res && res.success) {
      setIsEditModalOpen(false);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!statusConfirmTarget || isTogglingStatus) return;

    setIsTogglingStatus(true);
    const res = await toggleEmployeeStatus(statusConfirmTarget.id);
    setIsTogglingStatus(false);

    if (res && res.success) {
      setStatusConfirmTarget(null);
    }
  };

  const copyToClipboard = (text, label) => {
    navigator.clipboard?.writeText(text);
    showToast(`Copied ${label} (${text})`, 'info');
  };

  const empVisits = selectedEmployee
    ? visits.filter((v) => v.employeeId === selectedEmployee.id)
    : [];
  const empCompletedCount = empVisits.filter((v) => v.status === 'Completed').length;
  const empActiveCount = empVisits.filter((v) => v.status === 'In Progress').length;

  return (
    <div className="space-y-4">
      {/* Shared Hidden File Input for Add/Edit Modals */}
      <input
        type="file"
        ref={fileInputRef}
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />

      {/* Page Header & Team Metrics */}
      <div className="bg-white border border-slate-200 rounded-lg px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
            Sales Representatives
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage field sales personnel, assigned territories, credentials, and account status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs">
            <div className="px-3 py-1.5 rounded-md bg-slate-50 border border-slate-200">
              <span className="text-slate-500">Total: </span>
              <span className="font-semibold text-slate-900 tabular-nums">{counts.total}</span>
            </div>
            <div className="px-3 py-1.5 rounded-md bg-slate-50 border border-slate-200">
              <span className="text-slate-500">Active: </span>
              <span className="font-semibold text-emerald-700 tabular-nums">{counts.active}</span>
            </div>
            <div className="px-3 py-1.5 rounded-md bg-slate-50 border border-slate-200">
              <span className="text-slate-500">Inactive: </span>
              <span className="font-semibold text-slate-600 tabular-nums">{counts.inactive}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-md font-semibold text-xs text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:bg-blue-900 transition-colors cursor-pointer shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Representative</span>
          </button>
        </div>
      </div>

      {/* Sync Error Alert */}
      {dataError && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{dataError}</span>
          </div>
          <button
            type="button"
            onClick={refreshData}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white border border-rose-200 text-rose-700 font-medium hover:bg-rose-50 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Unified Toolbar & Table Workspace */}
      <div className="bg-white border border-slate-200 rounded-lg shadow-xs overflow-hidden">
        {/* Filter Toolbar */}
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, ID, email, or territory..."
              className="w-full h-9 pl-9 pr-3 text-[13px] rounded-md border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 justify-between sm:justify-end">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-md text-xs font-medium border border-slate-200">
              {['All', 'Active', 'Inactive'].map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`h-7 px-2.5 rounded transition-colors cursor-pointer ${
                    statusFilter === status
                      ? 'bg-white text-slate-900 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}

            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
              {filteredEmployees.length} of {employees.length}
            </span>
          </div>
        </div>

        {/* Employees Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-2.5 px-4 whitespace-nowrap">Representative</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Employee ID</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Phone</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Territory</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Visit Activity</th>
                <th className="py-2.5 px-4 text-center whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[13px]">
              {isLoadingData && employees.length === 0 ? (
                [1, 2, 3, 4].map((skeleton) => (
                  <tr key={skeleton} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-200" />
                        <div>
                          <div className="h-3.5 w-28 bg-slate-200 rounded mb-1" />
                          <div className="h-2.5 w-36 bg-slate-100 rounded" />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-4 w-16 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-24 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-28 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-20 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="h-5 w-16 bg-slate-200 rounded mx-auto" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-7 w-24 bg-slate-200 rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filteredEmployees.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                      <Users className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-slate-900">
                      {hasActiveFilters
                        ? 'No representatives match the current filter'
                        : 'No sales representatives added yet'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {hasActiveFilters
                        ? 'Clear your search query or status filter to view all team members.'
                        : 'Add your first field sales representative to issue workspace credentials.'}
                    </p>
                    <div className="mt-4">
                      {hasActiveFilters ? (
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset Filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleOpenAdd}
                          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#1D4ED8] hover:bg-[#1E40AF] text-xs font-semibold text-white cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Add Representative
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredEmployees.map((emp) => {
                  const repStats = visitStatsByEmployee[emp.id] || {
                    total: 0,
                    completed: 0,
                    active: false
                  };
                  return (
                    <tr
                      key={emp.id}
                      onClick={() => handleOpenDrawer(emp)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      {/* Employee Info */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <Avatar src={emp.avatar} name={emp.name} size="sm" />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate">{emp.name}</div>
                            <div className="text-[11px] text-slate-500 truncate">{emp.email}</div>
                          </div>
                        </div>
                      </td>

                      {/* Employee ID */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono text-xs font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 tabular-nums">
                            {emp.id}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              copyToClipboard(emp.id, 'Employee ID');
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 rounded cursor-pointer"
                            title="Copy Employee ID"
                            aria-label={`Copy ID ${emp.id}`}
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {emp.phone || '—'}
                      </td>

                      {/* Territory */}
                      <td className="py-3 px-4 text-slate-600">
                        <span className="line-clamp-1">{emp.territory || 'Unassigned'}</span>
                      </td>

                      {/* Visit Activity */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-xs tabular-nums">
                          <span className="font-semibold text-slate-800">{repStats.total}</span>
                          <span className="text-slate-400">visits</span>
                          {repStats.active && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium">
                              In Field
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <Badge status={emp.status} />
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div
                          className="inline-flex items-center justify-end gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => handleOpenDrawer(emp)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-[#1D4ED8] hover:bg-blue-50 transition-colors cursor-pointer"
                            title="View profile & visit activity"
                            aria-label={`View ${emp.name}`}
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(emp)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Edit details & password"
                            aria-label={`Edit ${emp.name}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setStatusConfirmTarget(emp)}
                            className={`h-8 w-8 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer ${
                              emp.status === 'Active'
                                ? 'text-rose-500 hover:bg-rose-50 hover:text-rose-700'
                                : 'text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                            title={
                              emp.status === 'Active' ? 'Deactivate Account' : 'Reactivate Account'
                            }
                            aria-label={
                              emp.status === 'Active'
                                ? `Deactivate ${emp.name}`
                                : `Activate ${emp.name}`
                            }
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Employee Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => !isSubmitting && setIsAddModalOpen(false)}
        title="Add Sales Representative"
        subtitle="Create an authorized field rep workspace account"
      >
        <form onSubmit={handleSaveAdd} className="space-y-4 text-xs">
          {/* Optional Photo Upload */}
          <div>
            <label className="block font-medium text-slate-700 mb-1.5">
              Profile Photo (Optional)
            </label>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-md border border-slate-200">
              <Avatar src={formData.avatar} name={formData.name || 'New Rep'} size="lg" />
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 px-3 rounded-md text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formData.avatar ? 'Change Photo' : 'Upload Photo'}</span>
                  </button>
                  {formData.avatar && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, avatar: '' }))}
                      className="h-8 px-2.5 rounded-md text-xs font-medium text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  Auto-resized to 256&times;256px JPEG. Monogram initials are used if left empty.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="add-emp-name" className="block font-medium text-slate-700 mb-1">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="add-emp-name"
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
                }}
                placeholder="e.g. Ramesh Agrawal"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.name && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-phone" className="block font-medium text-slate-700 mb-1">
                Mobile Number <span className="text-rose-600">*</span>
              </label>
              <input
                id="add-emp-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  if (formErrors.phone) setFormErrors({ ...formErrors, phone: '' });
                }}
                placeholder="+91 98270 XXXXX"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.phone && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="add-emp-email" className="block font-medium text-slate-700 mb-1">
                Work Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="add-emp-email"
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
                }}
                placeholder="name@inextsoftware.in"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.email && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="add-emp-territory" className="block font-medium text-slate-700 mb-1">
                Assigned Territory
              </label>
              <input
                id="add-emp-territory"
                type="text"
                value={formData.territory}
                onChange={(e) => setFormData({ ...formData, territory: e.target.value })}
                placeholder="e.g. Raipur Central & Pandri"
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="add-emp-password" className="block font-medium text-slate-700 mb-1">
              Initial Account Password <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <input
                id="add-emp-password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  if (formErrors.password) setFormErrors({ ...formErrors, password: '' });
                }}
                placeholder="Minimum 8 characters"
                autoComplete="new-password"
                className="w-full h-9 pl-9 pr-10 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {formErrors.password && (
              <p className="text-rose-600 text-[11px] mt-1">{formErrors.password}</p>
            )}
          </div>

          <div className="p-3 bg-slate-50 rounded-md border border-slate-200 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <p className="text-slate-600 text-[11px] leading-relaxed">
              Employee ID is auto-generated upon creation. Passwords are hashed server-side using bcrypt and cannot be retrieved in plain text after saving.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsAddModalOpen(false)}
              className="h-9 px-3.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-md font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Employee Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => !isSubmitting && setIsEditModalOpen(false)}
        title="Edit Sales Representative"
        subtitle={selectedEmployee ? `ID: ${selectedEmployee.id}` : undefined}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
          {/* Photo Upload */}
          <div>
            <label className="block font-medium text-slate-700 mb-1.5">Profile Photo</label>
            <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-md border border-slate-200">
              <Avatar src={formData.avatar} name={formData.name || 'Rep'} size="lg" />
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-8 px-3 rounded-md text-xs font-medium bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-slate-500" />
                    <span>{formData.avatar ? 'Replace Photo' : 'Upload Photo'}</span>
                  </button>
                  {formData.avatar && (
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, avatar: '' }))}
                      className="h-8 px-2.5 rounded-md text-xs font-medium text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">JPG, PNG, or WEBP (resized to 256px)</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="edit-emp-name" className="block font-medium text-slate-700 mb-1">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-emp-name"
                type="text"
                value={formData.name}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  if (formErrors.name) setFormErrors({ ...formErrors, name: '' });
                }}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.name && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.name}</p>
              )}
            </div>

            <div>
              <label htmlFor="edit-emp-phone" className="block font-medium text-slate-700 mb-1">
                Mobile Number <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-emp-phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => {
                  setFormData({ ...formData, phone: e.target.value });
                  if (formErrors.phone) setFormErrors({ ...formErrors, phone: '' });
                }}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.phone && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.phone}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="edit-emp-email" className="block font-medium text-slate-700 mb-1">
                Work Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="edit-emp-email"
                type="email"
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  if (formErrors.email) setFormErrors({ ...formErrors, email: '' });
                }}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              {formErrors.email && (
                <p className="text-rose-600 text-[11px] mt-1">{formErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="edit-emp-territory" className="block font-medium text-slate-700 mb-1">
                Territory
              </label>
              <input
                id="edit-emp-territory"
                type="text"
                value={formData.territory}
                onChange={(e) => setFormData({ ...formData, territory: e.target.value })}
                className="w-full h-9 px-3 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-emp-password" className="block font-medium text-slate-700 mb-1">
              Reset Password (Optional)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-3.5 h-3.5" />
              </div>
              <input
                id="edit-emp-password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => {
                  setFormData({ ...formData, password: e.target.value });
                  if (formErrors.password) setFormErrors({ ...formErrors, password: '' });
                }}
                placeholder="Leave blank to retain current password"
                autoComplete="new-password"
                className="w-full h-9 pl-9 pr-10 rounded-md border border-slate-300 text-[13px] bg-white focus:outline-hidden focus:border-[#1D4ED8] focus:ring-2 focus:ring-blue-600/15"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              </button>
            </div>
            {formErrors.password && (
              <p className="text-rose-600 text-[11px] mt-1">{formErrors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setIsEditModalOpen(false)}
              className="h-9 px-3.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 px-4 rounded-md font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Account Status Confirmation Modal */}
      <Modal
        isOpen={!!statusConfirmTarget}
        onClose={() => !isTogglingStatus && setStatusConfirmTarget(null)}
        title={
          statusConfirmTarget?.status === 'Active'
            ? 'Deactivate Representative Account'
            : 'Reactivate Representative Account'
        }
        subtitle={
          statusConfirmTarget
            ? `${statusConfirmTarget.name} (${statusConfirmTarget.id})`
            : undefined
        }
        maxWidth="max-w-md"
      >
        {statusConfirmTarget && (
          <div className="space-y-4 text-xs">
            <div
              className={`p-3.5 rounded-md border flex items-start gap-2.5 ${
                statusConfirmTarget.status === 'Active'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  statusConfirmTarget.status === 'Active' ? 'text-rose-600' : 'text-emerald-600'
                }`}
              />
              <p className="leading-relaxed">
                {statusConfirmTarget.status === 'Active'
                  ? 'Deactivating this account revokes login access immediately. Existing visit history remains preserved for audit records.'
                  : 'Reactivating this account restores field portal login and check-in permissions.'}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={() => setStatusConfirmTarget(null)}
                className="h-9 px-3.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 font-medium cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isTogglingStatus}
                onClick={handleConfirmToggleStatus}
                className={`h-9 px-4 rounded-md font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  statusConfirmTarget.status === 'Active'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {isTogglingStatus
                  ? 'Updating...'
                  : statusConfirmTarget.status === 'Active'
                  ? 'Deactivate Account'
                  : 'Activate Account'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Employee Details & Visit Activity Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="Representative Profile"
        subtitle={selectedEmployee ? `ID: ${selectedEmployee.id}` : undefined}
        width="max-w-lg"
      >
        {selectedEmployee && (
          <div className="space-y-5 text-xs">
            {/* Profile Summary Header */}
            <div className="flex items-start justify-between gap-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-3.5 min-w-0">
                <Avatar src={selectedEmployee.avatar} name={selectedEmployee.name} size="xl" />
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-slate-900 truncate">
                      {selectedEmployee.name}
                    </h4>
                    <Badge status={selectedEmployee.status} />
                  </div>
                  <p className="font-mono text-[11px] text-slate-500 font-medium">
                    ID: {selectedEmployee.id}
                  </p>
                  <p className="text-slate-600 flex items-center gap-1 text-xs">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{selectedEmployee.territory || 'Unassigned Territory'}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  handleOpenEdit(selectedEmployee);
                }}
                className="h-8 px-2.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Edit2 className="w-3 h-3" />
                Edit
              </button>
            </div>

            {/* Real Visit Metrics */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-md bg-white border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Total Visits
                </p>
                <p className="text-lg font-semibold text-slate-900 tabular-nums mt-1">
                  {empVisits.length}
                </p>
              </div>
              <div className="p-3 rounded-md bg-white border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  Completed
                </p>
                <p className="text-lg font-semibold text-emerald-700 tabular-nums mt-1">
                  {empCompletedCount}
                </p>
              </div>
              <div className="p-3 rounded-md bg-white border border-slate-200">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                  In Progress
                </p>
                <p className="text-lg font-semibold text-amber-700 tabular-nums mt-1">
                  {empActiveCount}
                </p>
              </div>
            </div>

            {/* Contact & Identity */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <h5 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px]">
                Contact &amp; Account Metadata
              </h5>
              <div className="p-3 rounded-md border border-slate-200 bg-white space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> Phone
                  </span>
                  <span className="font-mono font-medium text-slate-800 tabular-nums">
                    {selectedEmployee.phone}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" /> Email
                  </span>
                  <span className="font-medium text-slate-800 truncate">
                    {selectedEmployee.email}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> Joined Date
                  </span>
                  <span className="font-medium text-slate-800 tabular-nums">
                    {formatDate(selectedEmployee.joinDate)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                  <span className="text-slate-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-slate-400" /> Security
                  </span>
                  <span className="text-[11px] font-medium text-slate-600">
                    Password encrypted (bcrypt)
                  </span>
                </div>
              </div>
            </div>

            {/* Recent Visits */}
            <div className="space-y-2 pt-2 border-t border-slate-200">
              <h5 className="font-semibold text-slate-700 uppercase tracking-wider text-[11px] flex items-center justify-between">
                <span>Recent Field Visits</span>
                <span className="text-slate-400 font-normal tabular-nums">
                  {empVisits.length} total
                </span>
              </h5>
              <div className="space-y-2 max-h-60 overflow-y-auto pr-0.5">
                {empVisits.length === 0 ? (
                  <p className="text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-md">
                    No field visits recorded for this representative yet.
                  </p>
                ) : (
                  empVisits.slice(0, 6).map((v) => (
                    <div
                      key={v.id || v._id}
                      className="p-2.5 rounded-md border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">{v.customerName}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {formatDate(v.date)} &bull; {v.startTime}
                          {v.durationMinutes !== undefined && v.durationMinutes !== null
                            ? ` (${v.durationMinutes}m)`
                            : ''}
                        </p>
                      </div>
                      <Badge status={v.status} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
